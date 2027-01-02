<p align="center">
  <img src="src/lib/assets/svg/logos/relay-logo-full-color.svg" alt="Relay" width="180" />
</p>

# Relay

## Deploy

Relay runs with Docker Compose and can be hosted on any platform that supports Docker Compose. The steps below use Coolify.

### Requirements

- A Docker Compose-compatible host, or a Coolify instance
- This Git repository

### Environment variables

| Variable | Value |
| --- | --- |
| `ORIGIN` | Your public URL, for example `https://relay.example.com` |
| `BETTER_AUTH_SECRET` | Generate with `openssl rand -base64 32` |
| `MYSQL_PASSWORD` | Generate with `openssl rand -hex 16` |
| `MYSQL_ROOT_PASSWORD` | Generate with `openssl rand -hex 16` |

### Deploy with Coolify

1. In Coolify, create a new resource and choose **Docker Compose**.
2. Select this repository and use the included `docker-compose.yml`.
3. Add the environment variables listed above.
4. Configure your domain to route to port `3000`.
5. Deploy. Database migrations run automatically when the app starts.
6. Open your domain and register an account. The first registered user becomes an admin.

### Other Docker Compose hosts

Set the same environment variables, then run:

```sh
docker compose up -d --build
```

Route your reverse proxy to the `app` service on port `3000`. Database migrations run automatically when the app starts.

## License

MIT — see [LICENSE](LICENSE).
