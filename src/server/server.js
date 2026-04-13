/**
 * WebSocket 聊天室服务端
 *
 * 功能说明：
 * 1. 启动 HTTP 服务器，监听 8080 端口，用于提供客户端页面（index.html）
 * 2. 在同一 HTTP 服务器上挂载 WebSocket 服务，实现实时双向通信
 * 3. 当某个客户端发送消息时，将消息广播给所有已连接的客户端
 */

// ==================== 模块引入 ====================
// http: Node.js 内置模块，用于创建 HTTP 服务器
const http = require('http')
// ws: 第三方库（npm install ws），是目前最主流的 Node.js WebSocket 实现
const WebSocket = require('ws')
// fs: Node.js 内置文件系统模块，用于读取静态 HTML 文件
const fs = require('fs')
// path: Node.js 内置路径处理模块，用于拼接文件路径（兼容不同操作系统）
const path = require('path')

// ==================== HTTP 服务器（提供静态页面）====================
/**
 * 创建 HTTP 服务器
 * 作用：当浏览器访问 http://localhost:8080 时，返回 client/index.html 页面
 */
const server = http.createServer(function (req, res) {
  // 拼接客户端 HTML 文件的绝对路径
  // __dirname: 当前 server.js 所在目录（src/server/）
  // ../client/index.html: 从 src/server/ 回到 src/，再进入 client/ 目录找到 index.html
  fs.readFile(path.join(__dirname, '../client/index.html'), function (err, data) {
    if (err) {
      // 文件读取失败，返回 500 错误
      res.writeHead(500)
      return res.end('error')
    }
    // 文件读取成功，返回 HTML 内容给浏览器
    // 设置 Content-Type 为 text/html 并指定 utf-8 编码，防止中文乱码
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(data)
  })
})

// 启动 HTTP 服务，监听 8080 端口
// '0.0.0.0' 表示绑定到所有网络接口（IPv4），允许本机和局域网访问
server.listen(8080, '0.0.0.0', function () {
  console.log('HTTP 服务已启动: http://localhost:8080')
})

// ==================== WebSocket 服务器（实时通信）====================
/**
 * 创建 WebSocket 服务并挂载到已有的 HTTP server 上
 *
 * 这样做的好处：
 * - HTTP 和 WebSocket 共用同一个端口（8080），无需额外开端口
 * - WebSocket 握手请求会自动升级（Upgrade: websocket），普通 HTTP 请求正常返回页面
 */
const wss = new WebSocket.Server({ server })

/**
 * 监听客户端连接事件
 * 每当有新的客户端通过 new WebSocket('ws://localhost:8080') 连接时触发
 * 参数 ws: 代表当前连接的客户端的 WebSocket 实例
 */
wss.on('connection', function (ws) {
  console.log('new connection')

  /**
   * 监听消息事件：客户端调用 ws.send() 发送消息时触发
   * 参数 message: 客户端发送的数据（Buffer 类型）
   */
  ws.on('message', function (message) {
    console.log('received:', message.toString())

    /**
     * 广播消息：遍历所有已连接的客户端，将消息转发给每一个人
     * wss.clients: Set 集合，存储了所有当前连接的 WebSocket 客户端
     * readyState === WebSocket.OPEN: 只向处于"已连接"状态的客户端发送，
     *                              过滤掉可能正在关闭或已断开的连接
     */
    wss.clients.forEach(function (client) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message.toString())
      }
    })
  })

  /**
   * 监听连接关闭事件：客户端断开或调用 ws.close() 时触发
   * code: 关闭状态码（如 1000=正常关闭，1006=异常关闭等）
   * reason: 关闭原因字符串（可选）
   */
  ws.on('close', function (code, reason) {
    console.log('connection closed, code:', code, ', reason:', reason?.toString())
  })
})

console.log('WebSocket 服务已启动: ws://localhost:8080')
