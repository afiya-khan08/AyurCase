import { db } from "./firebase";
import { collection, getDocs } from "firebase/firestore";

export async function testFirebaseConnection() {
  try {
    const snapshot = await getDocs(collection(db, "users"));

    console.log("Firebase connected successfully!");
    console.log("Users found:", snapshot.size);
  } catch (error) {
    console.error("Firebase connection failed:", error);
  }
}