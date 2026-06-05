export function urlPathToOutputFile(path: string): string {
  const normalized = path.replace(/^\/+|\/+$/g, "");
  if (normalized === "") {
    return "index.html";
  }
  return `${normalized}/index.html`;
}
