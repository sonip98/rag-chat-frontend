import "./globals.css";

export const metadata = {
  title: "RAG Chat",
  description: "Chat with real-time news-powered RAG bot"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-100 text-gray-900 min-h-screen">{children}</body>
    </html>
  );
}
