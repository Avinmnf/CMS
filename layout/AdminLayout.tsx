import AppHeader from "./AppHeader";
import AppSidebar from './AppSidebar';
import Backdrop from './Backdrop';
import ChatToggle from "@/components/chat/ChatToggle";
import { useAuth } from "@/context/AuthContext";
console.log('AppSidebar =', AppSidebar);
export default function AdminLayout({ children }: { children: React.ReactNode }) {
      const { user, token } = useAuth();
    return (
        <div className="min-h-screen xl:flex">
            <div className="w-2/12">
                {/* Sidebar and Backdrop */}
                <AppSidebar />
            </div>
            {/* Main Content Area */}
            <div
                className={`flex-1 transition-all w-10/12 p-2 duration-300 ease-in-out font-shabnam`}
            >
                {/* Header */}
                <AppHeader />
                {/* Page Content */}
                <div className="w-full p-16">{children}</div>
                        {user && token && <ChatToggle currentUserId={user.id} />}

            </div>
        </div>
    );
}