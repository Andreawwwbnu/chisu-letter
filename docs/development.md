# 本地运行尺素

建议使用 Node.js 24 和 npm。在项目根目录运行以下命令，安装依赖并生成本地数据库配置。

```sh
npm ci
npm run build
```

## 初始化书桌

新建本地数据库时执行一次。此命令在本机创建信件和收藏两张表，已有这两张表时请跳过。

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_abandoned_cobalt_man.sql
```

运行 `npm run dev`，打开终端输出的本地地址。开发模式下，未登录的访问者共用 `development-desk` 书桌，请仅在本机使用。信件和收藏保存在本地 D1 中。仓库只含表结构，不含线上信件。

## 验证

```sh
node tests/desk.mjs
npx tsc --noEmit
```

测试使用内存数据库，覆盖信件读写、账号隔离、收藏和定时拆信等功能。拆信日期按北京时间零点计算。应用不会自动投递邮件。

## 部署

生产环境需要绑定名为 `DB` 的 Cloudflare D1 数据库并应用迁移。身份信息由可信网关注入。自行部署时请先配置身份验证，并在网关剔除客户端提供的同名身份请求头。详见[身份读取代码](../app/chatgpt-auth.ts)与[原始框架说明](vinext-starter.md)。
