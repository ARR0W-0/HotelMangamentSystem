# REST API Integration

This folder contains the client-side API layer for talking to your backend.

## Compatibility with React pages

| Area                   | API module      | Wired to API?                       | Pages                                                                                                            |
| ---------------------- | --------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Auth**               | `authApi`       | ✅ Yes (when `VITE_API_URL` is set) | Login, all layouts                                                                                               |
| **Rooms**              | `roomsApi`      | ❌ No (uses `hotelData`)            | AdminRoomsPage, ReceptionRoomsPage, ReceptionBookingsPage, HousekeeperRoomsPage, AdminReportsPage, etc.          |
| **Bookings**           | `bookingsApi`   | ❌ No                               | AdminBookingsPage, ReceptionManagePage, ReceptionCheckin/Checkout, ReceptionDashboardPage, ReceptionBookingsPage |
| **Guests**             | `guestsApi`     | ❌ No                               | AdminGuestsPage, ReceptionGuestsPage, ReceptionBookingsPage                                                      |
| **Attendance**         | `attendanceApi` | ❌ No                               | AdminAttendancePage, ReceptionAttendancePage, HousekeeperAttendancePage                                          |
| **Staff**              | `staffApi`      | ❌ No                               | AdminStaffPage                                                                                                   |
| **Housekeeping tasks** | `tasksApi`      | ❌ No                               | HousekeeperDashboardPage, HousekeeperTasksPage                                                                   |

**Data shape:** The API responses are designed to match what `hotelData` provides (e.g. room `{ id, number, floor, typeId, status, amenities }`, booking `{ id, guestId, roomId, checkIn, checkOut, status, ... }`). So once your backend returns the same shape, you can switch pages to use the API by replacing `hotelData` imports with `useEffect` + the corresponding `*Api` calls (and loading/error state).

**To wire a page to the API:** Use the pattern in “Using the API in components” below: `useState` + `useEffect` + the relevant API module. You can keep using `hotelData` when `VITE_API_URL` is not set so the app works without a backend.

## Setup

1. **Set the backend base URL**  
   Copy `.env.example` to `.env` in the project root and set:

   ```env
   VITE_API_URL=http://localhost:3000/api
   ```

   (Use your real backend URL; no trailing slash.)

2. **Auth token**  
   When using the API, login should return a `token`. The client stores it with the user in `sessionStorage` and sends it as `Authorization: Bearer <token>` on every request.

## What’s included

| File            | Role                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| `client.js`     | Base URL, `Authorization` header, `request()` and `api.get/post/put/patch/delete` helpers.                  |
| `auth.js`       | `authApi.login()`, `authApi.logout()`, `authApi.getMe()`.                                                   |
| `rooms.js`      | `roomsApi.getRooms()`, `getRoom()`, `getRoomTypes()`, `updateRoom()`, `updateRoomStatus()`.                 |
| `bookings.js`   | `bookingsApi.getBookings()`, `getBooking()`, `createBooking()`, `updateBooking()`, `updateBookingStatus()`. |
| `guests.js`     | `guestsApi.getGuests()`, `getGuest()`, `createGuest()`, `updateGuest()`.                                    |
| `attendance.js` | `attendanceApi.getAttendance()`, `getMyAttendance()`, `clockIn()`, `clockOut()`.                            |
| `staff.js`      | `staffApi.getStaff()`, `getStaffMember()`, `createStaff()`, `updateStaff()`.                                |
| `tasks.js`      | `tasksApi.getTasks()`, `getMyTasks()`, `getTask()`, `updateTask()`, `updateTaskStatus()`.                   |

## Expected backend shape (examples)

- **POST /auth/login**  
  Body: `{ username, password }`  
  Response: `{ user: { id, name, role, ... }, token: "..." }`

- **GET /rooms**  
  Response: array of rooms or `{ data: [...] }` / `{ rooms: [...] }`

- **PATCH /rooms/:id**  
  Body: `{ status: "available" }` (or other fields)

Same idea for `/bookings`, `/guests`, etc. The service helpers accept either a raw array or `{ data }` / `{ rooms }` and normalize to an array.

## Using the API in components

**Auth**  
Auth is already wired: when `VITE_API_URL` is set, `AuthProvider` uses `authApi.login()` and `authApi.logout()`.

**Data (e.g. rooms)**  
Use the API in a `useEffect` or a data-fetching hook and replace the static `hotelData` import:

```jsx
import { useState, useEffect } from "react";
import { roomsApi } from "../api";

function AdminRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    roomsApi
      .getRooms()
      .then(setRooms)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error: {error}</p>;
  // ... render rooms
}
```

**Optional: use API only when configured**  
You can keep using `hotelData` when `VITE_API_URL` is not set:

```js
const apiUrl = import.meta.env.VITE_API_URL;
const [rooms, setRooms] = useState(apiUrl ? [] : roomsFromHotelData);
useEffect(() => {
  if (!apiUrl) return;
  roomsApi.getRooms().then(setRooms).catch(setError);
}, [apiUrl]);
```

## CORS and dev proxy

If the backend runs on another port and you get CORS errors, add a proxy in `vite.config.js`:

```js
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
```

Then set `VITE_API_URL=` (empty) so requests go to same origin and Vite forwards `/api` to the backend.
