import { test, expect } from 'vitest'; // Wait, let's just write a raw node script that throws.
// Use native fetch

async function run() {
  const ts = Date.now();
  const email = `test_auth_${ts}@example.com`;
  const password = "StrongPassword123!";
  const name = "Test User";

  console.log("1. Signup -> validation -> user creation -> password hashing -> login");
  const signupRes = await fetch("http://localhost:3000/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name })
  });

  const signupBody = await signupRes.json();
  if (!signupRes.ok) throw new Error(`Signup failed: ${JSON.stringify(signupBody)}`);
  console.log("Signup success:", signupBody);

  // We should have a session cookie now. Let's get it.
  const cookies = signupRes.headers.get("set-cookie");
  if (!cookies) throw new Error("No session cookie set on signup");
  console.log("Session cookie received.");

  // Test session access (protected dashboard route proxy)
  console.log("2. Session -> protected dashboard");
  const meRes = await fetch("http://localhost:3000/api/auth/me", {
    headers: { "Cookie": cookies }
  });
  if (!meRes.ok) throw new Error("Could not access /api/auth/me");
  const meBody = await meRes.json();
  console.log("Logged in as:", meBody);

  console.log("3. Logout");
  const logoutRes = await fetch("http://localhost:3000/api/auth/logout", {
    method: "GET",
    redirect: "manual"
  });
  // It should clear the cookie
  const logoutCookies = logoutRes.headers.get("set-cookie");
  console.log("Logout redirect status:", logoutRes.status);
  
  console.log("4. Login again");
  const loginRes = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  if (!loginRes.ok) throw new Error("Login failed");
  const loginCookies = loginRes.headers.get("set-cookie");
  if (!loginCookies) throw new Error("No session cookie set on login");
  console.log("Login success.");

  // Verify session again
  const meRes2 = await fetch("http://localhost:3000/api/auth/me", {
    headers: { "Cookie": loginCookies }
  });
  if (!meRes2.ok) throw new Error("Could not access /api/auth/me after re-login");
  console.log("Fully verified.");
}

run().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
