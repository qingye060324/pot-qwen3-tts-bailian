param(
  [Parameter(Mandatory=$true)][string]$ApiKeyBase64,
  [Parameter(Mandatory=$true)][string]$TextBase64,
  [Parameter(Mandatory=$true)][string]$Voice,
  [Parameter(Mandatory=$true)][string]$WsUrl
)
$ErrorActionPreference = 'Stop'
function Decode-Utf8([string]$Value) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Value)) }
function Send-Event($Socket, $Object) {
  $json = $Object | ConvertTo-Json -Depth 10 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  $segment = [ArraySegment[byte]]::new($bytes)
  $Socket.SendAsync($segment, [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
}
$apiKey = Decode-Utf8 $ApiKeyBase64
$text = Decode-Utf8 $TextBase64
$socket = [Net.WebSockets.ClientWebSocket]::new()
$socket.Options.SetRequestHeader('Authorization', 'Bearer ' + $apiKey)
$socket.Options.SetRequestHeader('OpenAI-Beta', 'realtime=v1')
$cts = [Threading.CancellationTokenSource]::new([TimeSpan]::FromSeconds(90))
try {
  $socket.ConnectAsync([Uri]$WsUrl, $cts.Token).GetAwaiter().GetResult()
  Send-Event $socket @{ type='session.update'; session=@{ mode='server_commit'; voice=$Voice; response_format='wav'; sample_rate=24000 } }
  Send-Event $socket @{ type='input_text_buffer.append'; text=$text }
  Send-Event $socket @{ type='input_text_buffer.commit' }
  Send-Event $socket @{ type='response.create' }
  $audio = [IO.MemoryStream]::new()
  $buffer = New-Object byte[] 65536
  $builder = [Text.StringBuilder]::new()
  $finished = $false
  while(-not $finished -and $socket.State -eq [Net.WebSockets.WebSocketState]::Open) {
    $segment = [ArraySegment[byte]]::new($buffer)
    $received = $socket.ReceiveAsync($segment, $cts.Token).GetAwaiter().GetResult()
    if($received.MessageType -eq [Net.WebSockets.WebSocketMessageType]::Close) { break }
    [void]$builder.Append([Text.Encoding]::UTF8.GetString($buffer,0,$received.Count))
    if(-not $received.EndOfMessage) { continue }
    $message = $builder.ToString(); [void]$builder.Clear()
    $event = $message | ConvertFrom-Json
    if($event.type -eq 'error') { if($event.error -and $event.error.message){ throw $event.error.message } else { throw $message } }
    if($event.type -in @('response.audio.delta','response.output_audio.delta')) {
      $chunk = if($event.delta){$event.delta}else{$event.audio}
      if($chunk){$bytes=[Convert]::FromBase64String($chunk);$audio.Write($bytes,0,$bytes.Length)}
    }
    if($event.type -in @('response.done','session.finished','response.audio.done','response.output_audio.done')) {
      if($audio.Length -gt 0){$finished=$true}
    }
  }
  if($audio.Length -eq 0){throw 'No audio data was returned by the realtime API.'}
  [Console]::Out.Write([Convert]::ToBase64String($audio.ToArray()))
} catch {
  [Console]::Error.Write($_.Exception.Message)
  exit 1
} finally {
  if($socket.State -eq [Net.WebSockets.WebSocketState]::Open){$socket.CloseAsync([Net.WebSockets.WebSocketCloseStatus]::NormalClosure,'done',[Threading.CancellationToken]::None).GetAwaiter().GetResult()}
  $socket.Dispose(); $cts.Dispose()
}
