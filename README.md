# Asera-portal

Admin dashboard, subscriptions: tenant management and Intelligent Coding usage analytics.

- `src/` is the React app (Vite, MUI, Tailwind).
- `backend/` is the ASP.NET Core API (.NET 9, SQLite, EF Core).

## Run it locally

You need Node.js and the .NET 9 SDK. Rider installs the SDK for you.

**1. Start the API** (listens on `http://localhost:5086`)

- In Rider, open `backend/Asera/Asera.slnx`, pick **AseraBackend: http** and press Run, or
- from `backend/Asera/AseraBackend` run `dotnet run`.

On first start it creates `asera.db` (SQLite), applies the migrations and adds sample data.

**2. Start the web app**

```bash
npm install
npm run dev
```

Open the address Vite prints. If your usual port is busy it picks the next free one, and the API accepts any localhost port in development.

**3. Sign in**

In development the first admin comes from `backend/Asera/AseraBackend/appsettings.Development.json` (`Seed` section). That file holds a dev-only password and signing key, so never reuse them outside your machine.

## Roles

- **Admin** can view and change everything, and manage users.
- **Viewer** can view everything but cannot change anything.

## Database changes

Changes to the model need a migration. Run from `backend/Asera`:

```bash
dotnet dotnet-ef migrations add NameOfChange --project AseraBackend
```

The migration is applied automatically the next time the API starts.

## Settings outside development

| Setting | Purpose |
| --- | --- |
| `Jwt__Key` | Secret used to sign login tokens, at least 32 characters. The API will not start without it. |
| `ConnectionStrings__Default` | Database connection. |
| `Cors__Origins__0` | Address of the web app, for example `https://portal.example.com`. Add `__1`, `__2` for more. |
| `Seed__AdminEmail`, `Seed__AdminPassword` | Creates the first admin once. Remove them afterwards. |

Also:

- Fax account passwords are encrypted with ASP.NET Core Data Protection. Keys are kept in `App_Data/keys`. Keep that folder private and backed up, or stored passwords can no longer be read.
- Uploaded XLSX files are stored in `App_Data/uploads`.
- Serve the API over HTTPS. Outside development it redirects to HTTPS and sends HSTS.
- SQLite suits local development. For production use a server database such as SQL Server or PostgreSQL.
