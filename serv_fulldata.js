const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

/* ================= DB CONNECTION ================= */

const db = mysql.createPool({
  host: "127.0.0.1",
  user: "nodeuser",
  password: "node123",
  database: "masalamobile_newDB",
  waitForConnections: true,
  connectionLimit: 10
});

/* ================= SAFE QUERY ================= */

const runQuery = async (sql) => {
  try {
    const [rows] = await db.promise().query(sql);
    return rows;
  } catch (err) {
    console.error("❌ SQL ERROR:", err.message);
    throw err;
  }
};

/* ================= API ================= */

app.post("/:lang/homepage", async (req, res) => {
  try {
    const lang = req.params.lang || "en";

    /* HERO SLIDER */
    const hero = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath, postintro AS shortdescription 
      FROM articles WHERE status = 1 ORDER BY published_date DESC LIMIT 5
    `);

    /* TRENDING (Dark Block) */
    const trending = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath 
      FROM articles WHERE status = 1 ORDER BY published_date DESC LIMIT 10
    `);

    const filmgossip = await runQuery(`
  SELECT posttitle, post_url AS posturltitle, imagepath 
  FROM articles 
  WHERE status = 1 
    AND categoryid IN (
      SELECT categoryid 
      FROM category 
      WHERE category_url = 'film-gossip'
    )
  ORDER BY published_date DESC 
  LIMIT 8
`); 

      const tvlive = await runQuery(`
  SELECT posttitle, post_url AS posturltitle, imagepath 
  FROM articles 
  WHERE status = 1 
    AND categoryid IN (
      SELECT categoryid 
      FROM category 
      WHERE category_url = 'tv-live'
    )
  ORDER BY published_date DESC 
  LIMIT 8
`); 

    /* CELEBRITIES - ROUND CIRCLE */
    const celebrities = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath 
      FROM articles 
      WHERE status = 1 
        AND categoryid IN (SELECT categoryid FROM category 
                           WHERE category_url = 'celebrities' OR categoryname LIKE '%celebrity%')
      ORDER BY published_date DESC LIMIT 12
    `);

        const moviereview = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'movie-review'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 

  const biggboss = await runQuery(`
  SELECT posttitle, post_url AS posturltitle, imagepath, hashtag
  FROM articles
  WHERE status = 1 
    AND LOWER(hashtag) LIKE '%biggboss%'
  ORDER BY published_date DESC
  LIMIT 8
`);



    const fashion = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'fashion'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 
const temples = await runQuery(`
  SELECT posttitle, post_url AS posturltitle, imagepath, hashtag
  FROM articles
  WHERE status = 1 
    AND LOWER(hashtag) LIKE '%templesofindia%'
  ORDER BY published_date DESC
  LIMIT 8
`);
 const music = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'music'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 

    const health = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'health-wellness'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `);

    const Trailers = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'trailers'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `);

      const paparazzi = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'paparazzi'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 


             const travel = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'travel'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 

      const features = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'features'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `); 

        
    /* AUTO NEWS - NUMBERED CAROUSEL */
    const autoNews = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath 
      FROM articles 
      WHERE status = 1 
        AND categoryid IN (SELECT categoryid FROM category 
                           WHERE category_url LIKE '%auto%' OR categoryname LIKE '%auto%')
      ORDER BY published_date DESC LIMIT 8
    `);

  const Techgadgets = await runQuery(`
    SELECT posttitle, post_url AS posturltitle, imagepath 
    FROM articles 
    WHERE status = 1 
      AND categoryid IN (
        SELECT categoryid 
        FROM category 
        WHERE category_url = 'tech-gadgets'
      )
    ORDER BY published_date DESC 
    LIMIT 8
  `);
      
    /* SPORTS - NUMBERED CAROUSEL */
    const sports = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath 
      FROM articles 
      WHERE status = 1 
        AND categoryid IN (SELECT categoryid FROM category 
                           WHERE category_url LIKE '%sport%' OR categoryname LIKE '%sport%')
      ORDER BY published_date DESC LIMIT 8
    `);

    /* MOVIES */
    const movies = await runQuery(`
      SELECT a.posttitle, a.post_url AS posturltitle, a.imagepath 
      FROM articles a 
      JOIN category c ON a.categoryid = c.categoryid
      WHERE a.status = 1 
        AND (c.category_url LIKE '%movie%' OR c.categoryname LIKE '%Movie%')
      ORDER BY a.published_date DESC LIMIT 8
    `);

    /* NUMEROLOGY */
    const numerology = await runQuery(`
      SELECT posttitle, post_url AS posturltitle, imagepath, postintro AS shortdescription 
      FROM articles WHERE status = 1 AND categoryid = 67 
      ORDER BY published_date DESC LIMIT 6
    `);

    // you can add query later if needed

    // const mapPost = (p) => ({
    //   title: p.posttitle || "",
    //   post_url: p.posturltitle || "#",
    //   imagepath: p.imagepath || "",
    //   shortdescription: p.shortdescription || ""
    // });

    const mapPost = (p) => ({
  title: p.posttitle || "",
  articleurl: p.posturltitle || "",   // ✅ rename
  image: p.imagepath || "",
  categoryurl: p.category_url || "",  // ✅ ADD THIS
});

    const homedata = [
      { type: "main-slider", list: hero.map(mapPost) },
         { type: "light-block", title: "filmgossip", url: "/filmgossip", list: filmgossip.map(mapPost) },
      { type: "dark-block", title: "Trending", url: "/trending", list: trending.map(mapPost) },
            { type: "light-block", title: "Tv live", url: "/tvlive", list: tvlive.map(mapPost) },
 { type: "numerology-block", title: "Numerology", url: "/numerology", list: numerology.map(mapPost) },
  { type: "light-block", title: "moviereview", url: "/moviereview", list: moviereview.map(mapPost) },
      { type: "dark-block", title: "biggboss", url: "/biggboss", list: biggboss.map(mapPost) },


      // ✅ Round Circle for Celebrities (NEW)
      { type: "StorieSlider2", title: "Celebrities", url: "/celebrities", list: celebrities.map(mapPost) },

      // ✅ Numbered Carousel (Auto News & Sports)
      { type: "number-slider", title: "Auto News", url: "/auto-news", list: autoNews.map(mapPost) },
      { type: "number-slider", title: "Sports", url: "/sports", list: sports.map(mapPost) },

     
      // { type: "paparazzi-block", title: "Paparazzi", url: "/paparazzi", list:paparazzi.map(mapPost)  },
      { type: "light-block", title: "Movies", url: "/movies", list: movies.map(mapPost) },
            { type: "dark-block", title: "fashion", url: "/fashion", list: fashion.map(mapPost) },
            { type: "dark-block", title: "temples", url: "/temples", list: temples.map(mapPost) },
            { type: "light-block", title: "music", url: "/music", list: music.map(mapPost) },
            { type: "light-block", title: "health", url: "/health", list: health.map(mapPost) },
            //  { type: "light-block", title: "health", url: "/health", list: health.map(mapPost) },
            { type: "dark-block", title: "Techgadgets", url: "/Techgadgets", list: Techgadgets.map(mapPost) },
            { type: "light-block", title: "travel", url: "/travel", list: travel.map(mapPost) },
            { type: "light-block", title: "features", url: "/features", list: features.map(mapPost) },

    ];

    const navdata = await runQuery(`
      SELECT categoryname AS title, CONCAT('/', category_url) AS url 
      FROM category WHERE category_url IS NOT NULL LIMIT 15
    `);

    res.json({
      status: 1,
      data: { metadata: { title: "Mobile Masala", description: "Latest Entertainment News" }, navdata, homedata }
    });

  } catch (err) {
    console.error("❌ Homepage API Error:", err.message);
    res.status(500).json({ status: 0, message: "Server Error" });
  }
});

/* ================= START ================= */

app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});