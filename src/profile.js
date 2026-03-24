import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "./firebaseConfig.js";

// -------------------------------------------------------------
// Initialize profile page
// -------------------------------------------------------------
function initProfilePage() {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        await populateUserInfo(user.uid);
        await renderSavedHikes(user.uid);
    });
}

// -------------------------------------------------------------
// Populate user info
// -------------------------------------------------------------
async function populateUserInfo(userId) {
    try {
        const userRef = doc(db, "users", userId);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            const userData = userSnap.data();
            const { name = "", school = "", city = "" } = userData;

            document.getElementById("nameInput").value = name;
            document.getElementById("schoolInput").value = school;
            document.getElementById("cityInput").value = city;
        } else {
            console.log("No such user document!");
        }
    } catch (error) {
        console.error("Error getting user document:", error);
    }
}

// -------------------------------------------------------------
// Enable edit mode
// -------------------------------------------------------------
function editUserInfo() {
    document.getElementById("personalInfoFields").disabled = false;
}

// -------------------------------------------------------------
// Save updated user info
// -------------------------------------------------------------
async function saveUserInfo() {
    const user = auth.currentUser;
    if (!user) {
        alert("No user is signed in. Please log in first.");
        return;
    }

    const userName = document.getElementById("nameInput").value;
    const userSchool = document.getElementById("schoolInput").value;
    const userCity = document.getElementById("cityInput").value;

    try {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
            name: userName,
            school: userSchool,
            city: userCity
        });
        console.log("User document successfully updated!");
        document.getElementById("personalInfoFields").disabled = true;
    } catch (error) {
        console.error("Error updating user document:", error);
    }
}

// -------------------------------------------------------------
// Render saved hikes
// -------------------------------------------------------------
async function renderSavedHikes(userId) {
    const hikeCardGroup = document.getElementById("hikeCardGroup");
    const newcardTemplate = document.getElementById("savedCardTemplate");

    if (!hikeCardGroup || !newcardTemplate) {
        console.error("Missing #hikeCardGroup or #savedCardTemplate in HTML");
        return;
    }

    hikeCardGroup.innerHTML = "";

    try {
        const userRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userRef);

        if (!userDocSnap.exists()) {
            console.log("User does not exist:", userId);
            hikeCardGroup.innerHTML = "<p>User does not exist.</p>";
            return;
        }

        const userData = userDocSnap.data();
        const bookmarks = userData.bookmarks || [];

        console.log("Bookmarks:", bookmarks);

        if (bookmarks.length === 0) {
            hikeCardGroup.innerHTML = "<p>No saved hikes found.</p>";
            return;
        }

        for (const hikeId of bookmarks) {
            try {
                const hikeRef = doc(db, "hikes", hikeId);
                const hikeDocSnap = await getDoc(hikeRef);

                if (!hikeDocSnap.exists()) {
                    console.log("No hike document for ID:", hikeId);
                    continue;
                }

                const hikeData = hikeDocSnap.data();
                console.log("Loaded hike:", hikeId, hikeData);

                const newcard = newcardTemplate.content.cloneNode(true);
                newcard.querySelector(".card-title").innerText = hikeData.name || "Unnamed hike";
                newcard.querySelector(".card-text").textContent =
                    hikeData.details || `Located in ${hikeData.city || "Unknown city"}.`;
                newcard.querySelector(".card-length").innerText = hikeData.length || "N/A";
                newcard.querySelector(".card-image").src = `./images/${hikeData.code}.jpg`;
                newcard.querySelector("a").href = "eachHike.html?docID=" + hikeId;

                hikeCardGroup.appendChild(newcard);
            } catch (hikeError) {
                console.error("Error loading hike:", hikeId, hikeError);
            }
        }
    } catch (error) {
        console.error("Error rendering saved hikes:", error);
        hikeCardGroup.innerHTML = "<p>Something went wrong while loading saved hikes.</p>";
    }
}

// -------------------------------------------------------------
// Run after DOM loads
// -------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("#editButton")?.addEventListener("click", editUserInfo);
    document.querySelector("#saveButton")?.addEventListener("click", saveUserInfo);
    initProfilePage();
});