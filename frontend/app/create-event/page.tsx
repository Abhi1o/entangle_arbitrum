"use client";

import { useState, useEffect } from "react";
import EventPostingModal from "@/components/shared/event-posting-modal";

export default function CreateEventPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Auto-open modal when page loads
  useEffect(() => {
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    // Redirect back to dashboard when modal is closed
    window.location.href = "/dashboard";
  };

  return (
    <div className="">
      {/* Event Posting Modal */}
      <EventPostingModal 
        isModalOpen={isModalOpen} 
        onClose={handleCloseModal} 
      />
    </div>
  );
}
