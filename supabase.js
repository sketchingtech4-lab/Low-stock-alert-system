
const SUPABASE_URL = "https://wqmqoqufvdcahodudhbp.supabase.co";

const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndxbXFvcXVmdmRjYWhvZHVkaGJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg4MDAyMDYsImV4cCI6MjExNDM3NjIwNn0.t55Hz6BQQZSe-D8el5A65LgufmZPAz3tfTs858v_sOM";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("StockWise Supabase connected!");
