function validateRegistration(event) {
    event.preventDefault(); // Prevent form submission

    const username = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const dob = document.getElementById("dob").value;
    const gender = document.querySelector('input[name="gender"]:checked');
    const terms = document.getElementById("terms");
    const errorMessage = document.getElementById("error-message");

    // Clear previous error messages
    errorMessage.textContent = "";

    // Validation checks
    if (!username) {
        errorMessage.textContent = "Please enter your name.";
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        errorMessage.textContent = "Please enter a valid email address.";
        return false;
    }

    if (password.length < 8) {
        errorMessage.textContent = "Password must be at least 8 characters long.";
        return false;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/;
    if (!passwordRegex.test(password)) {
        errorMessage.textContent = "Password must include uppercase, lowercase, numbers, and special characters.";
        return false;
    }

    if (password !== confirmPassword) {
        errorMessage.textContent = "Passwords do not match!";
        return false;
    }

    if (!dob) {
        errorMessage.textContent = "Please enter your date of birth.";
        return false;
    }

    if (!gender) {
        errorMessage.textContent = "Please select your gender.";
        return false;
    }

    if (!terms.checked) {
        errorMessage.textContent = "You must agree to the terms and conditions.";
        return false;
    }

    // If all validations pass, submit the form
    document.getElementById("registerForm").submit();
}



function checkPasswordStrength() {
    const password = document.getElementById("password").value;
    const strengthBar = document.getElementById("password-strength-bar");
    const strengthText = document.getElementById("password-strength-text");
    let strength = 0;

    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    switch (strength) {
        case 0:
        case 1:
            strengthBar.style.width = "20%";
            strengthText.innerText = "Very Weak";
            strengthBar.style.backgroundColor = "red";
            break;
        case 2:
            strengthBar.style.width = "40%";
            strengthText.innerText = "Weak";
            strengthBar.style.backgroundColor = "orange";
            break;
        case 3:
            strengthBar.style.width = "60%";
            strengthText.innerText = "Moderate";
            strengthBar.style.backgroundColor = "yellow";
            break;
        case 4:
            strengthBar.style.width = "80%";
            strengthText.innerText = "Strong";
            strengthBar.style.backgroundColor = "lightgreen";
            break;
        case 5:
            strengthBar.style.width = "100%";
            strengthText.innerText = "Very Strong";
            strengthBar.style.backgroundColor = "green";
            break;
    }
}