# Backend

The backend requires `JWT_SECRET` to be set to a private, sufficiently long
random value. `MONGODB_URI` is optional and defaults to the local
`QUANLYMUONSACH` database.

In PowerShell, set the variables before starting the server:

```powershell
$env:JWT_SECRET = "<your-private-random-secret>"
$env:MONGODB_URI = "mongodb://127.0.0.1:27017/QUANLYMUONSACH"
npm run dev
```

Do not commit real secrets or environment files.
