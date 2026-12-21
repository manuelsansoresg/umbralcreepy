export async function post(action, body = {}) {
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
  const data = await response.json();
  if (response.status === 401 && action !== "login") location.assign("/acceso");
  if (!response.ok) throw Error(data.error);
  return data;
}
