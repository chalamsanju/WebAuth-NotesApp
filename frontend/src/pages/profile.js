import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import API from "../lib/api";
import Navbar from "../components/NavBar";

export default function Profile() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { register, handleSubmit, reset } = useForm();

  // Redirect to login if user is not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading]);

  // Update form with user data
  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        email: user.email,
      });
    }
  }, [user, reset]);

  const onSubmit = async (data) => {
    try {
      await API.put("/user/profile", data);
      alert("✅ Profile updated successfully!");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to update profile.");
    }
  };

  if (loading) return <p className="p-6 text-gray-600">Loading...</p>;
  if (!user) return null; // Avoid rendering form until user is loaded

  return (
    <>
      <Navbar />
      <div className="p-6 max-w-md mx-auto">
        <h2 className="text-2xl font-semibold mb-4">Edit Profile</h2>
        <form onSubmit={handleSubmit(onSubmit)}>
          <input
            {...register("name")}
            className="w-full p-2 border rounded mb-2"
            placeholder="Your Name"
          />
          <input
            {...register("email")}
            className="w-full p-2 border rounded mb-2"
            placeholder="Your Email"
          />
          <input
            {...register("password")}
            type="password"
            placeholder="New Password"
            className="w-full p-2 border rounded mb-2"
          />
          <button
            type="submit"
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            Save Changes
          </button>
        </form>
      </div>
    </>
  );
}
