function validateRegistration(event) {
    event.preventDefault(); // Prevent form submission

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const dob = document.getElementById("dob").value;
    const gender = document.querySelector('input[name="gender"]:checked');
    const terms = document.getElementById("terms");
    const errorMessage = document.getElementById("error-message");

    // Clear previous error messages
    errorMessage.textContent = "";

    // Check if name is provided
    if (!name) {
        errorMessage.textContent = "Please enter your name.";
        return false;
    }

    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        errorMessage.textContent = "Please enter a valid email address.";
        return false;
    }

    // Check if password is at least 8 characters long
    if (password.length < 8) {
        errorMessage.textContent = "Password must be at least 8 characters long.";
        return false;
    }

    // Check password strength (uppercase, lowercase, number, special character)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
    if (!passwordRegex.test(password)) {
        errorMessage.textContent = "Password must include uppercase, lowercase, numbers, and special characters.";
        return false;
    }

    // Check if passwords match
    if (password !== confirmPassword) {
        errorMessage.textContent = "Passwords do not match!";
        return false;
    }

    // Check if date of birth is provided
    if (!dob) {
        errorMessage.textContent = "Please enter your date of birth.";
        return false;
    }

    // Check if gender is selected
    if (!gender) {
        errorMessage.textContent = "Please select your gender.";
        return false;
    }

    // Check if terms are agreed to
    if (!terms.checked) {
        errorMessage.textContent = "You must agree to the terms and conditions.";
        return false;
    }

    // If all validations pass
    alert("Registration successful!");
    return true; // Allow form submission
}

function checkPasswordStrength() {
    const password = document.getElementById("password").value;
    const strengthBar = document.getElementById("password-strength-bar");
    const strengthText = document.getElementById("password-strength-text");

    // Reset the strength bar and text
    strengthBar.style.width = "0%";
    strengthText.textContent = "";

    if (password.length === 0) return;

    let strength = 0;

    // Check for lowercase letters
    if (/[a-z]/.test(password)) strength += 1;

    // Check for uppercase letters
    if (/[A-Z]/.test(password)) strength += 1;

    // Check for numbers
    if (/[0-9]/.test(password)) strength += 1;

    // Check for special characters
    if (/[!@#$%^&*]/.test(password)) strength += 1;

    // Check for length
    if (password.length >= 8) strength += 1;

    // Update the strength bar and text
    const strengthPercentage = (strength / 5) * 100;
    strengthBar.style.width = strengthPercentage + "%";

    if (strengthPercentage < 40) {
        strengthBar.style.backgroundColor = "red";
        strengthText.textContent = "Weak";
    } else if (strengthPercentage < 70) {
        strengthBar.style.backgroundColor = "orange";
        strengthText.textContent = "Moderate";
    } else {
        strengthBar.style.backgroundColor = "green";
        strengthText.textContent = "Strong";
    }
}