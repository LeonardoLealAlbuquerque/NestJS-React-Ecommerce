<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ yarn install
```

## Compile and run the project

### Setup

```bash
cp .env.example .env
cd backend
yarn install
DATABASE_SYNCHRONIZE=0 yarn migration:run
yarn start:dev
```

The React client is started from a separate terminal:

```bash
cd client
yarn install
cp .env.example .env
yarn dev
```

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Database setup

The single initial PostgreSQL migration creates the current tables, relations,
indexes, and constraints without inserting demo users or products. Set
`DATABASE_SYNCHRONIZE=0` before applying it to a new, empty database. Do not run
it against a database whose schema is already managed by TypeORM synchronization.

```bash
# Create the current schema
yarn migration:run

# Check migration status
yarn migration:show
```

## Validation and API errors

Request bodies and query parameters are validated globally: unknown fields are
rejected, valid values are transformed to their DTO types, and validation
failures use the same error envelope as other HTTP errors:

```json
{
  "statusCode": 400,
  "message": ["name must be longer than or equal to 3 characters"],
  "error": "Bad Request"
}
```

Unexpected server errors return a generic `500` message; their details are
written to the backend log rather than exposed in the response.

Production deployments must set `JWT_SECRET`, `CORS_ORIGINS`, database variables,
and `DATABASE_SYNCHRONIZE=0`. `CORS_ORIGINS` accepts a comma-separated list of
allowed frontend origins. API rate limits default to 100 requests per 60 seconds
and can be changed with `RATE_LIMIT_REQUESTS` and `RATE_LIMIT_TTL_MS`.

## Mercado Pago Checkout Pro sandbox

Payment credentials remain only in the backend environment. Copy
`backend/.env.example` to `backend/.env`, but replace placeholders locally:

```dotenv
MERCADO_PAGO_MODE=sandbox
MERCADO_PAGO_ACCESS_TOKEN=TEST-your-test-access-token
MERCADO_PAGO_WEBHOOK_SECRET=replace-with-your-webhook-secret
API_PUBLIC_URL=https://api.example.test
CLIENT_PUBLIC_URL=http://localhost:5173
```

The backend rejects modes other than `sandbox`, refuses live access tokens, and
does not expose these secrets through API responses or the React bundle.

The backend automatically allows `CLIENT_PUBLIC_URL` for credentialed browser
requests. Use `CORS_ORIGINS` for any additional comma-separated frontend
origins; development also allows `http://localhost:5173`. The Vite dev server
reads `CLIENT_PUBLIC_URL` from this backend environment file to allow its host,
so restart both servers after changing the tunnel URL.

The relevant endpoints are:

- `POST /api/v1/orders/:id/payment-preference`: authenticated; creates or reuses
  the sandbox preference for an order owned by the token subject.
- `POST /api/v1/payments/mercado-pago/webhook`: public notification endpoint;
  validates `x-signature`/`x-request-id` and consults the payment on Mercado Pago.

For a local webhook, expose the backend through an HTTPS tunnel and set
`API_PUBLIC_URL` to its public URL. Register:

```text
{API_PUBLIC_URL}/api/v1/payments/mercado-pago/webhook
```

Do not register a production endpoint or use a production access token while
validating this MVP.

### Manual test flow

1. Use Mercado Pago test accounts and test payment data.
2. Create an order through the application.
3. Confirm that the preference response contains `init_point`. The integration
   uses test credentials; do not substitute `sandbox_init_point` for this
   Checkout Pro test flow.
4. Open the checkout in a private browser window and use the test buyer account
   associated with the application and test payment data. Do not use a
   production account or real card.
5. Refresh or reopen the order confirmation page. Browser return parameters are
   not authoritative.
6. Wait for the signed webhook. A confirmed approved payment changes the order
   to `PAID`; rejected, pending, and cancelled states do not.
7. Repeat the webhook or retry the preference. The implementation must remain
   idempotent and must not create another order.

Do not execute real-card or production payments while validating this feature.
Run the external-provider suite without credentials:

```bash
yarn test payments/mercado-pago.client.spec.ts
yarn test payments/payments.service.spec.ts
yarn test:e2e
```

## Product catalog

The public catalog endpoint is `GET /api/v1/products`. It accepts `page`
(default `1`), `limit` (default `12`, maximum `100`), an optional `search` term
(name, brand, or description), and `isActive` (`true` by default; set `false`
to query inactive products). For example:

```text
GET /api/v1/products?search=headphones&page=1&limit=12
```

The response contains the paginated `items` and page metadata. Product
creation, editing, deletion, and promotion routes still require authentication.

To retrieve one product, use `GET /api/v1/products/:id`. Only active products
are returned; unknown or inactive identifiers return `404 Not Found`.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
