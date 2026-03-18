import { redirect } from "next/navigation";

export const metadata = {
    title: "GoCart. - Store Dashboard",
    description: "GoCart. - Store Dashboard",
};

export default function RootAdminLayout({ children }) {
    void children;
    redirect('/admin');
}
