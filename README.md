# Pot Qwen3 TTS Realtime 百炼插件

通过百炼 `qwen3-tts-flash-realtime` 为 Pot 提供语音合成。

## 功能
- 本地判断中文、英语、日语、韩语、法语、西班牙语、德语、俄语、意大利语和葡萄牙语
- 每种语言独立选择音色
- 可切换为使用 Pot 传入的语言
- 使用官方 WebSocket 实时接口，最终返回完整音频给 Pot

## 实现说明
Pot 的 JS 网络工具不能为浏览器 WebSocket 设置 Authorization 请求头，因此插件包含 `qwen-tts-helper.ps1`。它使用 Windows 自带 PowerShell/.NET ClientWebSocket 连接百炼，不需要安装额外运行时。

API Key 会作为 Base64 编码的短期进程参数传递给辅助脚本；它不会被写入文件，但具有本机进程查看权限的程序可能在合成期间看到该参数。

## 安装
安装 `plugin.com.pot-app.qwen3-tts-realtime-bailian.potext`，在 Pot 的语音合成服务中填写百炼 API Key，并分别选择各语言音色。
