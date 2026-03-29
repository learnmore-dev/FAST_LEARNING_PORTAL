import { useEffect, useState } from "react";
import axios from "axios";


const API = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
});

// 🔥 GET enquiry
export const getEnquiry = (id) => API.get(`/enquiry/${id}/`);

// 🔥 UPDATE enquiry + comment
export const updateEnquiry = (id, data) =>
  API.put(`/enquiry/${id}/`, data);



export default function EnquiryDetails() {
  const [enquiry, setEnquiry] = useState({});
  const [comments, setComments] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [newComment, setNewComment] = useState("");

  const enquiryId = 1; // 👈 dynamic karo (router se)

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:8000/api/enquiry/${enquiryId}/`);
      setEnquiry(res.data);
      setComments(res.data.comments);
      setCounsellors(res.data.counsellors);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    setEnquiry({ ...enquiry, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.put(`http://127.0.0.1:8000/api/enquiry/${enquiryId}/`, enquiry);

      if (newComment) {
        await axios.post(`http://127.0.0.1:8000/api/comment/`, {
          enquiry: enquiryId,
          comment: newComment,
        });
      }

      alert("Updated Successfully");
      fetchData();
      setNewComment("");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container mt-4">
      <div className="card p-4">
        <form onSubmit={handleSubmit}>
          <div className="row">

            {/* LEFT - COMMENTS */}
            <div className="col-md-6">
              <h5>Comments</h5>

              <textarea
                className="form-control mb-3"
                rows="4"
                placeholder="Add comment"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
              />

              {comments.length > 0 ? (
                comments.map((c, i) => (
                  <div key={i} className="card p-2 mb-2">
                    <strong>{c.counsellor_name}</strong>
                    <small className="text-muted d-block">{c.created_at}</small>
                    <p>{c.comment}</p>
                  </div>
                ))
              ) : (
                <p>No comments</p>
              )}
            </div>

            {/* RIGHT - FORM */}
            <div className="col-md-6">
              <h5>Enquiry Details</h5>

              <input name="name" value={enquiry.name || ""} onChange={handleChange} className="form-control mb-2" placeholder="Name" />
              <input name="mobile" value={enquiry.mobile || ""} onChange={handleChange} className="form-control mb-2" placeholder="Mobile" />
              <input name="email" value={enquiry.email || ""} onChange={handleChange} className="form-control mb-2" placeholder="Email" />
              <input name="course" value={enquiry.course || ""} onChange={handleChange} className="form-control mb-2" placeholder="Course" />

              <select name="source" value={enquiry.source || ""} onChange={handleChange} className="form-control mb-2">
                <option value="">Select Source</option>
                <option>Call</option>
                <option>Email</option>
                <option>WhatsApp</option>
                <option>Walk-in</option>
              </select>

              <select name="status" value={enquiry.status || ""} onChange={handleChange} className="form-control mb-2">
                <option>Today</option>
                <option>In Progress</option>
                <option>Closed</option>
                <option>Joined</option>
              </select>

              <select name="training_mode" value={enquiry.training_mode || ""} onChange={handleChange} className="form-control mb-2">
                <option>Online</option>
                <option>Classroom</option>
                <option>Corporate</option>
              </select>

              <input name="city" value={enquiry.city || ""} onChange={handleChange} className="form-control mb-2" placeholder="City" />

              <input type="date" name="next_followup"
                value={enquiry.next_followup || ""}
                onChange={handleChange}
                className="form-control mb-2"
              />

              <select name="counsellor" value={enquiry.counsellor || ""} onChange={handleChange} className="form-control mb-2">
                <option value="">Select Counsellor</option>
                {counsellors.map((u) => (
                  <option key={u.id} value={u.id}>{u.username}</option>
                ))}
              </select>
            </div>

          </div>

          <div className="text-center mt-4">
            <button className="btn btn-primary px-5">Update</button>
          </div>
        </form>
      </div>
    </div>
  );
}