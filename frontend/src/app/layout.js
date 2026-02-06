import "./globals.css";
import Header from "../components/Header";

export const metadata = {
  title: "Smart Attendance",
  description: "RFID and manual attendance tracking"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="app-body">
        <div className="page-shell">
          <Header />
          {children}
        </div>
      </body>
    </html>
  );
}
