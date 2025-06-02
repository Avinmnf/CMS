import AppHeader from "./AppHeader";
import AppSidebar from './AppSidebar';
import Backdrop from './Backdrop';
console.log('AppSidebar =', AppSidebar);
export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen xl:flex">
            <div className="w-2/12">
                {/* Sidebar and Backdrop */}
                <AppSidebar />
                <Backdrop />
            </div>
            {/* Main Content Area */}
            <div
                className={`flex-1 transition-all w-4/5 p-2 duration-300 ease-in-out font-shabnam`}
            >
                {/* Header */}
                <AppHeader />
                {/* Page Content */}
                <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">{children}</div>
            </div>
        </div>
    );
}