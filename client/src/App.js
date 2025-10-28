import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

function Login({ onLogin }) {
  const [email,setEmail]=useState(''),[pass,setPass]=useState('');
  const submit=async()=>{
    try{
      const res = await axios.post(API + '/api/auth/login',{ email, password: pass });
      localStorage.setItem('token', res.data.token);
      onLogin(res.data.user);
    }catch(e){ alert(e.response?.data?.error || 'Login failed') }
  }
  return (<div style={{maxWidth:360, margin:'40px auto', padding:20, background:'#fff7f0', borderRadius:12}}>
    <h2>Login</h2>
    <input placeholder='Email' value={email} onChange={e=>setEmail(e.target.value)} style={{width:'100%', padding:8, marginBottom:8}}/>
    <input placeholder='Password' type='password' value={pass} onChange={e=>setPass(e.target.value)} style={{width:'100%', padding:8, marginBottom:8}}/>
    <button onClick={submit} style={{padding:8, width:'100%', background:'#7c3aed', color:'#fff', border:0, borderRadius:6}}>Login</button>
  </div>);
}

function Signup({ onSignup }) {
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[pass,setPass]=useState('');
  const submit=async()=>{
    try{
      await axios.post(API + '/api/auth/signup',{ name, email, password: pass });
      alert('Signup success — please login');
      onSignup();
    }catch(e){ alert(e.response?.data?.error || 'Signup failed') }
  }
  return (<div style={{maxWidth:360, margin:'40px auto', padding:20, background:'#f0fff4', borderRadius:12}}>
    <h2>Signup</h2>
    <input placeholder='Name' value={name} onChange={e=>setName(e.target.value)} style={{width:'100%', padding:8, marginBottom:8}}/>
    <input placeholder='Email' value={email} onChange={e=>setEmail(e.target.value)} style={{width:'100%', padding:8, marginBottom:8}}/>
    <input placeholder='Password' type='password' value={pass} onChange={e=>setPass(e.target.value)} style={{width:'100%', padding:8, marginBottom:8}}/>
    <button onClick={submit} style={{padding:8, width:'100%', background:'#06b6d4', color:'#fff', border:0, borderRadius:6}}>Signup</button>
  </div>);
}

function NoteCard({note, onDelete, onAI}) {
  return (<div style={{background:'#fff', padding:12, borderRadius:12, boxShadow:'0 6px 18px rgba(0,0,0,0.06)', marginBottom:12}}>
    <div style={{display:'flex', justifyContent:'space-between'}}>
      <div><strong>{note.title}</strong><div style={{color:'#6b7280'}}>{note.content.slice(0,120)}</div></div>
      <div>
        <button onClick={()=>onAI('summarize', note)} style={{marginRight:8}}>✂️ Summarize</button>
        <button onClick={()=>onAI('explain', note)} style={{marginRight:8}}>🧠 Explain</button>
        <button onClick={()=>onAI('quiz', note)} style={{marginRight:8}}>❓ Quiz</button>
        <button onClick={()=>onDelete(note._id)} style={{background:'#ef4444', color:'#fff', border:0, borderRadius:6}}>Delete</button>
      </div>
    </div>
  </div>);
}

export default function App(){
  const [user, setUser] = useState(null);
  const [viewSignup, setViewSignup] = useState(false);
  const [notes, setNotes] = useState([]);
  const [title,setTitle]=useState(''),[content,setContent]=useState('');
  const token = localStorage.getItem('token');

  useEffect(()=> {
    if (token) {
      // fetch user notes
      fetchNotes();
      // set user as logged (simple)
      setUser({ email: 'me' });
    }
  }, []);

  const authHeader = () => ({ headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }});

  const fetchNotes = async () => {
    try{
      const res = await axios.get(API + '/api/notes', authHeader());
      setNotes(res.data);
    }catch(e){ console.error(e); }
  };

  const addNote = async () => {
    try{
      const res = await axios.post(API + '/api/notes', { title, content }, authHeader());
      setNotes([res.data, ...notes]);
      setTitle(''); setContent('');
    }catch(e){ alert('Failed to add note. Check backend/login'); }
  };

  const deleteNote = async (id) => {
    await axios.delete(API + '/api/notes/' + id, authHeader());
    setNotes(notes.filter(n=>n._id !== id));
  };

  const doAI = async (action, note) => {
    try{
      const res = await axios.post(API + '/api/ai-action', { action, text: note.content }, authHeader());
      alert(action.toUpperCase()+":\n\n" + res.data.result);
    }catch(e){
      alert('AI failed: ' + (e.response?.data?.error || e.message));
    }
  };

  if (!token) {
  return (
    <div>
      {viewSignup ? (
        <Signup onSignup={() => setViewSignup(false)} />
      ) : (
        <Login onLogin={() => setUser({ email: "me" })} />
      )}
      <div style={{ textAlign: "center", marginTop: 10 }}>
        {viewSignup ? (
          <button
            onClick={() => setViewSignup(false)}
            style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer" }}
          >
            Already have an account? Login
          </button>
        ) : (
          <button
            onClick={() => setViewSignup(true)}
            style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer" }}
          >
            Don’t have an account? Sign Up
          </button>
        )}
      </div>
    </div>
  );
}


  return (
    <div style={{padding:20, background:'linear-gradient(135deg,#fef3c7,#ede9fe)', minHeight:'100vh'}}>
      <div style={{maxWidth:900, margin:'20px auto'}}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20}}>
          <h1>AI Notes Assistant</h1>
          <div>
            <button onClick={() => { localStorage.removeItem('token'); window.location.reload(); }} style={{marginRight:8}}>Logout</button>
          </div>
        </div>

        <div style={{display:'flex', gap:20}}>
          <div style={{flex:1}}>
            <div style={{marginBottom:12}}>
              <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} style={{width:'100%', padding:10, borderRadius:8, border:0}}/>
              <textarea placeholder="Write your note..." value={content} onChange={e=>setContent(e.target.value)} style={{width:'100%', padding:10, borderRadius:8, border:0, marginTop:8}} rows={6}></textarea>
              <div style={{display:'flex', gap:8, marginTop:8}}>
                <button onClick={addNote} style={{padding:10, background:'#06b6d4', color:'#fff', border:0, borderRadius:8}}>Add Note</button>
                <button onClick={()=>{ setTitle(''); setContent(''); }} style={{padding:10, background:'#f97316', color:'#fff', border:0, borderRadius:8}}>Clear</button>
              </div>
            </div>

            <div>
              {notes.map(n=> <NoteCard key={n._id} note={n} onDelete={deleteNote} onAI={doAI} />)}
            </div>
          </div>

          <div style={{width:300}}>
            <div style={{background:'#fff', padding:12, borderRadius:12, boxShadow:'0 6px 18px rgba(0,0,0,0.06)'}}>
              <h3>About</h3>
              <p style={{fontSize:13}}>AI Notes Assistant — colorful, soft dashboard. Use AI tools on notes with floating buttons.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
