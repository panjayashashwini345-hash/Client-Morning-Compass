# Client Morning Compass (ClientDesk) ☀️

A calm, morning-first client, task, and payment management workspace designed for freelancers and boutique agencies. Built with a warm sunrise aesthetic, AI-powered chat extraction, and clear financial tracking in Indian Rupees (₹).

---

## ✨ Key Features

### 🌅 Calm Morning Desk Experience
- **Time-Based Greeting & Sunrise UI:** Greets you dynamically based on India Standard Time (IST) against a soft sunrise gradient (peach, warm yellow, and sky blue) with full **Dark Mode** support.
- **At-a-Glance Summary Pills:** Instant visibility into **Due Today**, **Overdue Tasks**, and **₹ Pending** right from the header.
- **Responsive Mobile Navigation:** Dedicated bottom tab bar (`Today`, `Board`, `Clients`, `Add`) for quick check-ins on the go.

### 🤖 AI-Powered Workflows
- **Paste or Upload Chat to Extract:** Paste raw WhatsApp/client messages or upload a **chat screenshot**—the AI automatically parses action items, deadlines, and payment amounts into an editable preview before saving.
- **Today's Top 3:** Automatically highlights the 3 most critical open tasks for the day with a one-line explanation for why each matters.
- **One-Click Client Updates:** Generates friendly, WhatsApp-ready progress summaries based on each client's recently completed tasks (last 14 days) with a single copy button.

### 📋 Task, Client & Payment Tracking
- **Kanban & Priority Views:** Organize open tasks across **Urgent**, **Soon**, and **Later** priority chips, complete with subtle confetti celebrations when marking tasks done.
- **Client Health Indicators:** Color-coded avatars and health statuses for every client:
  - 🟢 **Green:** All tasks and payments on track
  - 🟡 **Amber:** Deliverable due within 2 days
  - 🔴 **Red:** Overdue task or late payment
- **INR Financial Strip:** Tracks **Total Pending**, **Received This Month**, and **Most Overdue Payment** formatted in Indian numbering (`₹1,25,000`).
- **Demo Mode & Full CRUD:** Start immediately with pre-loaded sample data or a clean slate, with full create, edit, and delete controls for clients, tasks, and payments.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS
- **UI & Styling:** shadcn/ui, Lucide Icons, Custom Sunrise Theme
- **Backend & Database:** Lovable Cloud / Supabase (with Row-Level Security enabled)
- **AI Capabilities:** Multimodal text & screenshot parsing, task prioritization, and automated status drafting

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or bun

### Local Installation

1. **Clone the repository**
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/client-morning-compass.git
   cd client-morning-compass
