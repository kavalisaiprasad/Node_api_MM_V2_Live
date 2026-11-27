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

const runQuery = async (sql, params = []) => {
  try {
    const [rows] = await db.promise().query(sql, params);
    return rows;
  } catch (err) {
    console.error("❌ SQL ERROR:", err.message);
    throw err;
  }
};

/* ================= NAV MENU BUILDER ================= */

const buildMenu = (rows) => {
  const grouped = {};

  rows.forEach((item) => {
    const group = item.category_group_id || 0;

    // Create parent if not exists
    if (!grouped[group]) {
      grouped[group] = {
        title: item.group_name || item.title, // fallback
        subtitle: []
      };
    }

    // Push submenu
    grouped[group].subtitle.push({
      title: item.title,
      url: `/${item.category_url}`
    });
  });

  return Object.values(grouped);
};

/* ================= HOMEPAGE API ================= */

app.post("/:lang/homepage", async (req, res) => {
  try {
    const lang = req.params.lang || "en";


    const mapPost = (p) => ({
      title: p.posttitle || "",
      post_url: p.posttitle_new || "#",
      imagepath: p.imagepath || "",
      categoryurl: p.category_url || "news"
    });

    /* ================= MAIN QUERIES FROM post TABLE ================= */
    const hero = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' ORDER BY p.published_date DESC LIMIT 5
    `);

    const trending = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' ORDER BY p.published_date DESC LIMIT 10
    `);

    const celebrities = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' 
        AND (c.category_url = 'celebrities' OR c.categoryname LIKE '%celebrity%')
      ORDER BY p.published_date DESC LIMIT 12
    `);

    const filmgossip = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'film-gossip' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const tvlive = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'tv-live' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const moviereview = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'movie-review' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const biggboss = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND LOWER(p.hashtag) LIKE '%biggboss%' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const fashion = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'fashion' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const temples = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND LOWER(p.hashtag) LIKE '%temples%' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const music = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'music' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const health = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'health-wellness' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const trailers = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'trailers' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const paparazzi = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'paparazzi' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const travel = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'travel' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const features = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'features' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const autoNews = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND (c.category_url LIKE '%auto%' OR c.categoryname LIKE '%auto%') 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const sports = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND (c.category_url LIKE '%sport%' OR c.categoryname LIKE '%sport%') 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    const movies = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND (c.category_url LIKE '%movie%' OR c.categoryname LIKE '%Movie%') 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    /* ================= NUMEROLOGY FROM paparazzi_post TABLE ================= */
    const numerology = await runQuery(`
      SELECT 
        posttitle,
        posttitle_new,
        imagepath,
        videopath
      FROM paparazzi_post 
      WHERE cat_type = 'numerology' 
        AND status = 'Publish' 
      ORDER BY published_date DESC LIMIT 8
    `);

    /* ================= Tech Gadgets ================= */
    const techgadgets = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' AND c.category_url = 'tech-gadgets' 
      ORDER BY p.published_date DESC LIMIT 8
    `);

    /* ================= HOMEDATA (All your sections) ================= */
    const homedata = [
      { type: "main-slider", list: hero.map(mapPost) },
      { type: "dark-block", title: "Trending", url: "/trending", list: trending.map(mapPost) },

      // Round Circle Celebrities
      { type: "celebrities-circle", title: "Celebrities", url: "/celebrities", list: celebrities.map(mapPost) },

      // Light Blocks
      { type: "light-block", title: "Film Gossip", url: "/film-gossip", list: filmgossip.map(mapPost) },
      { type: "light-block", title: "TV Live", url: "/tvlive", list: tvlive.map(mapPost) },
      { type: "light-block", title: "Movie Review", url: "/movie-review", list: moviereview.map(mapPost) },
      { type: "light-block", title: "Bigg Boss", url: "/biggboss", list: biggboss.map(mapPost) },
      { type: "light-block", title: "Fashion", url: "/fashion", list: fashion.map(mapPost) },
      { type: "light-block", title: "Temples", url: "/temples", list: temples.map(mapPost) },
      { type: "light-block", title: "Music", url: "/music", list: music.map(mapPost) },
      { type: "light-block", title: "Health & Wellness", url: "/health", list: health.map(mapPost) },
      { type: "light-block", title: "Trailers", url: "/trailers", list: trailers.map(mapPost) },
      { type: "light-block", title: "Paparazzi", url: "/paparazzi", list: paparazzi.map(mapPost) },
      { type: "light-block", title: "Travel", url: "/travel", list: travel.map(mapPost) },
      { type: "light-block", title: "Features", url: "/features", list: features.map(mapPost) },
      { type: "light-block", title: "Tech Gadgets", url: "/tech-gadgets", list: techgadgets.map(mapPost) },

      // Numbered Carousels
      { type: "number-slider", title: "Auto News", url: "/auto-news", list: autoNews.map(mapPost) },
      { type: "number-slider", title: "Sports", url: "/sports", list: sports.map(mapPost) },

      // Movies
      { type: "light-block", title: "Movies", url: "/movies", list: movies.map(mapPost) },

      // Numerology (from paparazzi_post)
      { type: "numerology-block", title: "Numerology", url: "/numerology", list: numerology.map(p => ({
          title: p.posttitle,
          post_url: p.posttitle_new,
          imagepath: p.imagepath,
          categoryurl: "numerology"
        }))
      }
    ];

    const navdata = await runQuery(`
      SELECT categoryname AS title, CONCAT('/', category_url) AS url 
      FROM category WHERE category_url IS NOT NULL LIMIT 20
    `);

    res.json({
      status: 1,
      data: {
        metadata: { title: "Mobile Masala", description: "Latest Entertainment News" },
        navdata,
        homedata
      }
    });

  } catch (err) {
    console.error("❌ Homepage API Error:", err.message);
    res.status(500).json({ status: 0, message: "Server Error" });
  }
});


/* ================= ARTICLE API ================= */

const createSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

/* ================= ARTICLE API ================= */
app.post("/article", async (req, res) => {
  try {
    const { articlename } = req.body;

    if (!articlename) {
      return res.status(400).json({ status: 0, message: "articlename required" });
    }

    let articleRows = [];
    let isVideoContent = false;

    /* =========================================================
       ✅ 1. CHECK IN paparazzi_post FIRST (VIDEOS)
    ========================================================= */
    articleRows = await runQuery(
      `
      SELECT 
        postid,
        posttitle,
        posttitle_new,
        description,
        imagepath,
        videopath,
        published_date,
        hitcount,
        cat_type
      FROM paparazzi_post
      WHERE posttitle_new = ?
        AND status = 'Publish'
      LIMIT 1
      `,
      [articlename]
    );

    if (articleRows.length > 0) {
      isVideoContent = true;
    } else {
      /* =========================================================
         ✅ 2. FALLBACK TO NORMAL post TABLE
      ========================================================= */
      articleRows = await runQuery(
        `
        SELECT 
          p.postid,
          p.posttitle,
          p.posttitle_new,
          p.description,
          p.imagepath,
          p.published_date,
          p.hitcount,
          p.categoryid,
          c.categoryname,
          c.category_url
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE p.posttitle_new = ?
          AND p.status = 'Publish'
        LIMIT 1
        `,
        [articlename]
      );
    }

    if (articleRows.length === 0) {
      return res.json({ status: 0, message: "Article not found" });
    }

    const a = articleRows[0];

    /* =========================================================
       ✅ MAIN ARTICLE DATA
    ========================================================= */
    const articledata = {
      postid: a.postid,
      title: a.posttitle,
      description: a.description,
      image: a.imagepath,
      date: a.published_date,
      views: a.hitcount || 0,
      categorytitle: isVideoContent
        ? (a.cat_type || "").charAt(0).toUpperCase() + (a.cat_type || "").slice(1)
        : a.categoryname,
      categoryurl: isVideoContent
        ? (a.cat_type || "").toLowerCase()
        : (a.category_url || "").toLowerCase(),
      articleurl: a.posttitle_new,
      video: isVideoContent ? a.videopath : null
    };

    /* =========================================================
       ✅ RELATED ARTICLES
    ========================================================= */
    let relatedarticledata = [];

    if (isVideoContent) {
      /* ===== FROM paparazzi_post ===== */
      const relatedRows = await runQuery(
        `
        SELECT 
          posttitle,
          posttitle_new AS articleurl,
          imagepath,
          videopath,
          cat_type
        FROM paparazzi_post
        WHERE LOWER(cat_type) = LOWER(?)
          AND posttitle_new != ?
          AND status = 'Publish'
        ORDER BY published_date DESC
        LIMIT 5
        `,
        [a.cat_type, a.posttitle_new]
      );

      relatedarticledata = relatedRows.map(p => ({
        title: p.posttitle,
        articleurl: p.articleurl,
        image: p.imagepath,
        imagepath: p.imagepath,
        video: p.videopath,
        categorytitle: (p.cat_type || "").charAt(0).toUpperCase() + (p.cat_type || "").slice(1),
        categoryurl: (p.cat_type || "").toLowerCase()
      }));

    } else {
      /* ===== FROM post TABLE ===== */
      const relatedRows = await runQuery(
        `
        SELECT 
          p.posttitle,
          p.posttitle_new AS articleurl,
          p.imagepath,
          c.categoryname,
          c.category_url
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE p.categoryid = ?
          AND p.postid != ?
          AND p.status = 'Publish'
        ORDER BY p.published_date DESC
        LIMIT 5
        `,
        [a.categoryid, a.postid]
      );

      relatedarticledata = relatedRows.map(p => ({
        title: p.posttitle,
        articleurl: p.articleurl,
        image: p.imagepath,
        imagepath: p.imagepath,
        categorytitle: p.categoryname,
        categoryurl: (p.category_url || "").toLowerCase()
      }));
    }

    /* =========================================================
       ✅ TRENDING (CATEGORY ARTICLE)
    ========================================================= */
    const trendingRows = await runQuery(
      `
      SELECT 
        p.posttitle,
        p.posttitle_new AS articleurl,
        p.imagepath,
        c.categoryname,
        c.category_url
      FROM post p
      LEFT JOIN category c ON p.categoryid = c.categoryid
      WHERE p.status = 'Publish'
      ORDER BY p.published_date DESC
      LIMIT 8
      `
    );

    const categoryarticle = trendingRows.map(p => ({
      title: p.posttitle,
      articleurl: p.articleurl,
      image: p.imagepath,
      imagepath: p.imagepath,
      categorytitle: p.categoryname,
      categoryurl: (p.category_url || "").toLowerCase()
    }));

    /* =========================================================
       ✅ FINAL RESPONSE
    ========================================================= */
    res.json({
      status: 1,
      data: {
        metadata: {
          title: articledata.title,
          description: articledata.title
        },
        articledata,
        relatedarticledata,
        categoryarticle,
        ads: [
          {
            adslot: "/123456/mobile_banner_1",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_1",
            desktop_adsizes: [[728, 90]],
            adnumber: 1
          },
          {
            adslot: "/123456/mobile_banner_2",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_2",
            desktop_adsizes: [[728, 90]],
            adnumber: 2
          },
          {
            adslot: "/123456/mobile_banner_3",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_3",
            desktop_adsizes: [[728, 90]],
            adnumber: 3
          }
        ]
      }
    });

  } catch (err) {
    console.error("❌ ARTICLE ERROR:", err.message);
    res.status(500).json({ status: 0, message: "Server Error" });
  }
});

/* ================= START ================= */

app.post("/:lang/categorypage", async (req, res) => {
  try {
    const langParam = (req.params.lang || "en").toLowerCase();
    const name = req.body?.name || req.query?.name;
    const page = parseInt(req.body?.page || req.query?.page || 1);

    if (!name) {
      return res.json({ status: 0, message: "Category name is required" });
    }

    const langMap = {
      en: "English",
      te: "Telugu",
      ta: "Tamil",
      hi: "Hindi"
    };

    const languageName = langMap[langParam] || "English";

    const limit = 24;
    const offset = (page - 1) * limit;

    let posts = [];
    let total = 0;

    /* =========================================================
       ✅ SPECIAL VIDEO CATEGORIES (IMPORTANT FIX)
    ========================================================= */
    const videoCategories = ["numerology", "paparazzi", "trailers"];

    if (videoCategories.includes(name)) {

      /* ===== FETCH FROM paparazzi_post ===== */
      posts = await runQuery(
        `
        SELECT 
          postid,
          posttitle,
          posttitle_new,
          imagepath,
          videopath,
          published_date
        FROM paparazzi_post
        WHERE cat_type = ?
          AND status = 'Publish'
        ORDER BY published_date DESC
        LIMIT ? OFFSET ?
        `,
        [name, limit, offset]
      );

      /* ===== COUNT ===== */
      const countRows = await runQuery(
        `
        SELECT COUNT(*) as total
        FROM paparazzi_post
        WHERE cat_type = ?
          AND status = 'Publish'
        `,
        [name]
      );

      total = countRows[0]?.total || 0;

      /* ===== FORMAT ===== */
      posts = posts.map(p => ({
        postid: p.postid,
        title: p.posttitle,
        articleurl: p.posttitle_new,
        image: p.imagepath,
        video: p.videopath, // 🔥 important
        categorytitle: name.charAt(0).toUpperCase() + name.slice(1),
        categoryurl: name
      }));

    } else {

      /* =========================================================
         ✅ NORMAL CATEGORIES (post table)
      ========================================================= */
      posts = await runQuery(
        `
        SELECT 
          p.postid,
          p.posttitle,
          p.posttitle_new,
          p.imagepath,
          c.categoryname,
          c.category_url
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE c.category_url = ?
          AND p.status = 'Publish'
          AND (p.language = ? OR p.language IS NULL OR p.language = '')
        ORDER BY p.published_date DESC
        LIMIT ? OFFSET ?
        `,
        [name, languageName, limit, offset]
      );

      const countRows = await runQuery(
        `
        SELECT COUNT(*) as total
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE c.category_url = ?
          AND p.status = 'Publish'
          AND (p.language = ? OR p.language IS NULL OR p.language = '')
        `,
        [name, languageName]
      );

      total = countRows[0]?.total || 0;

      posts = posts.map(p => ({
        postid: p.postid,
        title: p.posttitle,
        articleurl: p.posttitle_new,
        image: p.imagepath,
        categorytitle: p.categoryname,
        categoryurl: p.category_url
      }));
    }

    /* ================= GROUP INTO ROWS ================= */
    const categorydata = [];
    for (let i = 0; i < posts.length; i += 4) {
      categorydata.push(posts.slice(i, i + 4));
    }

    /* ================= PAGINATION ================= */
    const totalPages = Math.ceil(total / limit);
    const paginationurls = [];

    if (page > 1) paginationurls.push({ "«": page - 1 });

    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);

    for (let i = start; i <= end; i++) {
      paginationurls.push({ [i]: i });
    }

    if (page < totalPages) paginationurls.push({ "»": page + 1 });

    /* ================= RESPONSE ================= */
    res.json({
      status: 1,
      data: {
        metadata: {
          title: `${name} - Mobile Masala`,
          description: `Latest ${name} news`
        },
        pagetitle: name,
        categorydata,
        pagination: {
          paginationnumber: page,
          paginationurls
        },
        ads: [
          {
            adslot: "/123456/mobile_banner_1",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_1",
            desktop_adsizes: [[728, 90]],
            adnumber: 1
          },
          {
            adslot: "/123456/mobile_banner_2",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_2",
            desktop_adsizes: [[728, 90]],
            adnumber: 2
          },
          {
            adslot: "/123456/mobile_banner_3",
            adsizes: [[300, 250]],
            desktop_adslot: "/123456/desktop_banner_3",
            desktop_adsizes: [[728, 90]],
            adnumber: 3
          }
        ]
      }
    });

  } catch (err) {
    console.error("❌ Category Page Error:", err.message);
    res.status(500).json({ status: 0, message: "Server Error" });
  }
});

/* ================= SEARCH API (Optional but recommended) ================= */

app.post("/:lang/search", async (req, res) => {
  try {
    const lang = req.params.lang || "en";
    const name = req.body?.name || req.query?.name;
const page = parseInt(req.body?.page || req.query?.page || 1);

    if (!name) {
      return res.json({ status: 0, message: "Search keyword required" });
    }

    const limit = 24;
    const offset = (parseInt(page) - 1) * limit;

    const searchResults = await runQuery(`
      SELECT 
        p.postid,
        p.posttitle,
        p.posttitle_new,
        p.imagepath,
        p.published_date,
        c.category_url
      FROM post p
      LEFT JOIN category c ON p.categoryid = c.categoryid
      WHERE (p.posttitle LIKE ? OR p.description LIKE ?)
        AND p.status = 'Publish'
      ORDER BY p.published_date DESC
      LIMIT ? OFFSET ?
    `, [`%${name}%`, `%${name}%`, limit, offset]);

    const [countRows] = await runQuery(`
      SELECT COUNT(*) as total 
      FROM post p
      WHERE (p.posttitle LIKE ? OR p.description LIKE ?)
        AND p.status = 'Publish'
    `, [`%${name}%`, `%${name}%`]);

   const total = countRows[0]?.total || 0;
    const totalPages = Math.ceil(total / limit);

    const paginationurls = [];

// ✅ PREVIOUS BUTTON
if (page > 1) {
  paginationurls.push({ "<<": page - 1 });
}

// ✅ PAGE NUMBERS (limit to 10 pages like live site)
const start = Math.max(1, page - 5);
const end = Math.min(totalPages, page + 5);

for (let i = start; i <= end; i++) {
  paginationurls.push({ [i]: i });
}

// ✅ NEXT BUTTON
if (page < totalPages) {
  paginationurls.push({ ">>": page + 1 });
}

    res.json({
      status: 1,
      data: {
        metadata: { title: `Search: ${name}` },
        pagetitle: `Search Results for "${name}"`,
        categorydata: [searchResults],
        pagination: {
          paginationnumber: parseInt(page),
          paginationurls
        },
          ads: [
  {
    adslot: "/123456/mobile_banner_1",
    adsizes: [[300, 250]],
    desktop_adslot: "/123456/desktop_banner_1",
    desktop_adsizes: [[728, 90]],
    adnumber: 1
  },
  {
    adslot: "/123456/mobile_banner_2",
    adsizes: [[300, 250]],
    desktop_adslot: "/123456/desktop_banner_2",
    desktop_adsizes: [[728, 90]],
    adnumber: 2
  },
  {
    adslot: "/123456/mobile_banner_3",
    adsizes: [[300, 250]],
    desktop_adslot: "/123456/desktop_banner_3",
    desktop_adsizes: [[728, 90]],
    adnumber: 3
  }
]
      }
    });

  } catch (err) {
    console.error("❌ Search API Error:", err.message);
    res.status(500).json({ status: 0, message: "Server Error" });
  }
});


app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});