import { useState } from "react";
import api from "../api";
import { useNavigate } from "react-router-dom";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../constants";
import "../styles/tailwind.css";

function Form({ route, method }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const [focusedField, setFocusedField] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };
  const [isLoading, setIsLoading] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const name = method === "login" ? "Login" : "Register";

  const handleSubmit = async (e) => {
    setIsLoading(true);
    e.preventDefault();
    setTimeout(() => setIsLoading(false), 2000);
    try {
      const res = await api.post(route, { username, password });
      if (method === "login") {
        localStorage.setItem(ACCESS_TOKEN, res.data.access);
        localStorage.setItem(REFRESH_TOKEN, res.data.refresh);
        navigate("/");
      } else {
        navigate("/login");
      }
    } catch (error) {
      let message = "Terjadi kesalahan saat login";

      if (error.response) {
        // Server responded with error status
        if (error.response.status === 401) {
          message = "Username atau password salah";
        } else if (error.response.status === 404) {
          message = "User tidak ditemukan";
        } else if (error.response.status >= 500) {
          message = "Server mengalami gangguan";
        } else if (error.response.data?.message) {
          message = error.response.data.message;
        }
      } else if (error.request) {
        // Network error
        message = "Tidak dapat terhubung ke server";
      }

      showErrorNotification(message);
    } finally {
      setIsLoading(false);
    }
  };

  const showErrorNotification = (message) => {
    setErrorMessage(message);
    setShowError(true);
    // Auto hide after 5 seconds
    setTimeout(() => {
      setShowError(false);
    }, 5000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100 flex items-center justify-center px-4 py-8">
      {/* Background blur */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-100 animate-blob"></div>
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-100 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-100 animate-blob animation-delay-4000"></div>

      {/* Error Notification Pop-up */}
      {showError && (
        <div className="fixed top-4 right-4 z-50 transform transition-all duration-500 ease-out animate-slide-in">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-md shadow-red-500/20 border border-red-200/50 p-4 max-w-sm">
            <div className="flex items-start space-x-3">
              {/* Error Icon */}
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>

              {/* Error Content */}
              <div className="flex-1 min-w-0">
                <h3
                  className="text-sm font-semibold text-red-900 mb-1"
                  style={{
                    fontFamily:
                      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  Login Gagal
                </h3>
                <p
                  className="text-sm text-red-700"
                  style={{
                    fontFamily:
                      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  {errorMessage}
                </p>
              </div>

              {/* Close Button */}
              <button
                onClick={() => setShowError(false)}
                className="flex-shrink-0 p-1 rounded-lg hover:bg-red-100/50 transition-colors duration-200"
              >
                <svg
                  className="w-4 h-4 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-1 bg-red-200/50 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full animate-progress"></div>
            </div>
          </div>
        </div>
      )}

      <div className="relative w-full max-w-md">
        {/* Form card */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-blue-500/10 p-8 border border-white/20 transition-all duration-300 hover:shadow-blue-500/20">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-1/2 h-60 bg-gradient-to-br from-white-500 to-white-600 rounded-2xl border-2 border-red-500 mb-6 transform transition-all duration-300 hover:scale-105 shadow-lg shadow-green-800/25 hover:shadow-green-500/40">
              <img
                src={`${window.location.origin}/pemkot_ambon.png`}
                alt="Pemerintah Kota Ambon"
                crossOrigin="anonymous"
                className="w-40 h-52 text-white"
                width="200"
              />
            </div>
            <h1
              className="text-2xl font-semibold text-gray-900 mb-2"
              style={{
                fontFamily:
                  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              {name}
            </h1>
            <p
              className="text-gray-600"
              style={{
                fontFamily:
                  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              Masuk ke akun Anda
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div className="space-y-2">
              <label
                htmlFor=""
                className={`block text-base font-medium transition-colors duration-200 ${
                  focusedField === "username"
                    ? "text-green-600"
                    : "text-gray-700"
                }`}
                style={{
                  fontFamily:
                    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                Username
              </label>
              <div className="relative">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  className={`
                    w-full px-4 py-3 rounded-xl border-2 bg-white/50 backdrop-blur-sm
                    transition-all duration-300 ease-in-out
                    focus:outline-none focus:ring-0
                    ${
                      focusedField === "username"
                        ? "text-base border-green-500 shadow-lg shadow-green-500/20 bg-white/80 text-green-600 font-bold"
                        : "text-base border-gray-200 hover:border-gray-300 text-gray-700 font-semibold"
                    }
                  `}
                  style={{
                    fontFamily:
                      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  onFocus={() => setFocusedField("username")}
                  onBlur={() => setFocusedField(null)}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label
                htmlFor="password"
                className={`block text-base font-medium transition-colors duration-200 ${
                  focusedField === "password"
                    ? "text-green-600"
                    : "text-gray-700"
                }`}
                style={{
                  fontFamily:
                    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  className={`
                    w-full px-4 py-3 pr-12 rounded-xl border-2 bg-white/50 backdrop-blur-sm
                    transition-all duration-300 ease-in-out
                    focus:outline-none focus:ring-0
                    ${
                      focusedField === "password"
                        ? "border-green-500 shadow-lg shadow-green-500/20 bg-white/80 text-green-600 font-bold"
                        : "border-gray-200 hover:border-gray-300 text-gray-700 font-semibold"
                    }
                  `}
                  style={{
                    fontFamily:
                      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  onFocus={() => setFocusedField("password")}
                  onBlur={() => setFocusedField(null)}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className={`
                    absolute right-3 top-1/2 transform -translate-y-1/2
                    p-1 rounded-md transition-all duration-200
                    hover:bg-gray-100/50 focus:outline-none focus:ring-2 focus:ring-green-500/20
                    ${
                      focusedField === "password"
                        ? "text-green-600"
                        : "text-gray-500"
                    }
                  `}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    // hide password
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                      />
                    </svg>
                  ) : (
                    // show password
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`
                w-full py-3 px-4 rounded-xl font-semibold text-white
                bg-gradient-to-r from-green-600 to-green-800
                hover:from-green-600 hover:to-green-700
                focus:outline-none focus:ring-4 focus:ring-green-500/20
                transition-all duration-300 ease-in-out
                transform hover:scale-[1.02] active:scale-[0.98]
                shadow-lg shadow-green-500/25 hover:shadow-green-500/40
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
              `}
              style={{
                fontFamily:
                  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              }}
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  {name}...
                </div>
              ) : (
                name
              )}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }

        @keyframes slide-in {
          0% {
            transform: translateX(100%);
            opacity: 0;
          }
          100% {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
        
        @keyframes progress {
          0% {
            width: 100%;
          }
          100% {
            width: 0%;
          }
        }
        .animate-progress {
          animation: progress 5s linear;
        }
      `}</style>
    </div>
  );
}

export default Form;