import AdminLayout from "@/components/admin/AdminLayout";

export const metadata = {
    title: "GoBook. - Admin",
    description: "GoBook. - Admin",
};

export default function RootAdminLayout({ children }) {

    return (
        <>
            <AdminLayout>
                {children}
            </AdminLayout>
        </>
    );
}
