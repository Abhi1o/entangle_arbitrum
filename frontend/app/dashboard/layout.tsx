import Container from "@/components/layout/container";
import React from "react";
import DashHeader from "@/components/layout/DashHeader";
import Footer from "@/components/layout/footer";

// Add metadata for the dashboard route
export const metadata = {
	title: "Dashboard | Carpe Tempus",
	description: "View and manage your events, auctions, and activities on your Carpe Tempus dashboard.",
	robots: {
		index: false,
		follow: false,
		googleBot: {
			index: false,
			follow: false,
			"max-video-preview": -1,
			"max-image-preview": "large",
			"max-snippet": -1,
		},
	},
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="min-h-screen dashboard-bg text-gray-300 font-sans">
			<main>
				<DashHeader />
				<Container>{children}</Container>
				<Footer />
			</main>
		</div>
	);
};

export default DashboardLayout;
