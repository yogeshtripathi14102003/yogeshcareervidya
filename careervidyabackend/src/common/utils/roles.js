// Older code set role "student" when an admin removed a sub-admin's access.
// That role exists nowhere else, so those accounts could log in but every
// dashboard and student API turned them away. They are ordinary users.
// Read-time only: nothing is written to the database.
export const effectiveRole = (role) => (role === "student" || !role ? "user" : role);
