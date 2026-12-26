// Admin preview frame (shown inside the admin panel's phone / desktop preview).
// It only displays data sent to it by the admin window — never indexed.
export const metadata = { title: "Preview", robots: { index: false, follow: false } };

export default function PreviewLayout({ children }) {
  return children;
}
