import React from "react";

export default function Settings({ user, run, checked, db, busy }) {
  return (
    <form
      className="box"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.target;
        run(async () => {
          const { password, repeat } = Object.fromEntries(new FormData(form));
          if (password !== repeat) throw Error("Passwords must match");
          await checked(db.auth.updateUser({ password }));
          form.reset();
        }, "Password updated");
      }}
    >
      <h2>Account security</h2>
      <p>{user.email}</p>
      {["password", "repeat"].map((k) => (
        <label key={k}>
          {k === "password"
            ? "New password (16+ characters)"
            : "Repeat password"}
          <input
            required
            minLength={16}
            maxLength={72}
            type="password"
            name={k}
            autoComplete="new-password"
          />
        </label>
      ))}
      <button disabled={busy} className="primary">
        Change password
      </button>
    </form>
  );
}
