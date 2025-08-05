import React, { useState } from 'react';
import './feedbacksection.css';

const FeedbackSection = () => {
  const [formData, setFormData] = useState({
    username: '',
    feedback: '',
    rating: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.username || !formData.rating) {
      setError("Username and rating are required.");
      return;
    }

    try {
      const token = localStorage.getItem('token');
      // const res = await fetch(`${process.env.REACT_APP_BASE_URL}/feedback`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(formData),
      // });

      const res = await fetch(`${process.env.REACT_APP_BASE_URL}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(formData)
  });

      const data = await res.json();

      if (res.ok) {
        setSubmitted(true);
      } else {
        setError(data.error || "Failed to submit feedback.");
      }
    } catch (err) {
      console.error("Feedback submission error:", err);
      setError("An error occurred while submitting feedback.");
    }
  };

  return (
  <div className="feedback-full-width">
    <div className="feedback-section mt-5">
      <h3>Feedback & Suggestions</h3>

      {submitted ? (
        <div className="thank-you-msg"> Thank you for your feedback!</div>
      ) : (
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="username"
            placeholder="Your Name"
            value={formData.username}
            onChange={handleChange}
            required
          />

          <select
            name="rating"
            value={formData.rating}
            onChange={handleChange}
            required
          >
            <option value="">Rate your experience</option>
            <option value="5">🌟🌟🌟🌟🌟 (Excellent)</option>
            <option value="4">🌟🌟🌟🌟 (Good)</option>
            <option value="3">🌟🌟🌟 (Average)</option>
            <option value="2">🌟🌟 (Poor)</option>
            <option value="1">🌟 (Very Poor)</option>
          </select>

          <textarea
            name="feedback"
            placeholder="Leave any additional comments (optional)"
            value={formData.feedback}
            onChange={handleChange}
          />

          <button className="submit-feedback-btn" onClick={handleSubmit}>
  Submit Feedback
</button>


          {error && <div className="error-msg"> {error}</div>}
        </form>
      )}
    </div>
    </div>
  );
};

export default FeedbackSection;
