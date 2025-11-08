export default function ProfileCard({ user, notes }) {
  return (
    <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-6 rounded-2xl shadow-lg mb-6 flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold">
          Welcome back, {user?.name || "User"} 👋
        </h2>
        <p className="text-sm text-blue-100 mt-1">
          You have <span className="font-semibold">{notes.length}</span> notes
          in total.
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm">Email:</p>
        <p className="font-semibold">{user?.email}</p>
      </div>
    </div>
  );
}
