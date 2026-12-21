# Creating the first Super Admin

No account is an administrator by default, and Google sign-in can never create one. The first Super Admin is created
from the server command line by someone with access to the deployment's environment.

1. Make sure the database is migrated and roles exist:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
2. Register on the website (`/register`) with the owner's email, or sign in with Google using it.
3. Verify the email (click the link). Google accounts are already verified.
4. Run, with the production `DATABASE_URL` in the environment:
   ```bash
   npm run admin:bootstrap -- owner@yourdomain.com
   ```
   The script refuses if a Super Admin already exists, if the account does not exist, or if its email is not verified.
   It records the change in the audit log.
5. Sign out and sign in again. You land in `/admin`.

After that, give other staff access from **Admin → Users** (add a staff member, or change roles of an existing account).
Keep at least two Super Admin accounts for recovery; the system refuses to remove the last active Super Admin.

If every Super Admin is lost, restore access by running a one-off SQL statement against the database that inserts a
`UserRole` row for a verified user and the `SUPER_ADMIN` role, then audit why it happened.
