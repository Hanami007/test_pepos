import './globals.css';

export const metadata = {
  title: 'Task Management System',
  description: 'A premium task management web application',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
