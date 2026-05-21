import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <main className="main-content">
        <TopBar />
        <div className="page-content animate-fade-in">
          {children}
        </div>
      </main>
    </>
  );
}
