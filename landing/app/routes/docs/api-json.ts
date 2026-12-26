import spec from "../../../../openapi.json";

const body = JSON.stringify(spec);

export function loader() {
  return new Response(body, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
