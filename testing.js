const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const NodeCache = require("node-cache");

const app = express();
app.use(cors());
app.use(express.json());

/* ================= DB ================= */

const db = mysql.createPool({
  host: "127.0.0.1",
  user: "nodeuser",
  password: "node123",
  database: "masalamobile_newDB",
  waitForConnections: true,
  connectionLimit: 10
});

const runQuery = async (sql, params = []) => {
  const [rows] = await db.promise().query(sql, params);
  return rows;
};

/* ================= CACHE ================= */

const cache = new NodeCache({ stdTTL: 60 });

/* ================= LANGUAGE ================= */

const langMap = {
  en: "English",
  tl: "Telugu",
  hi: "Hindi"
};

/* ================= FETCH ALL POSTS (ONE QUERY) ================= */

const getAllPosts = async (language) => {
  return await runQuery(`
    SELECT 
      p.postid,
      p.posttitle,
      p.posttitle_new,
      p.imagepath,
      p.published_date,
      p.hashtag,
      c.categoryname,
      c.category_url
    FROM post p
    LEFT JOIN category c ON p.categoryid = c.categoryid
    WHERE p.status = 'Publish'
      AND (p.language = ? OR p.language IS NULL OR p.language = '')
    ORDER BY p.published_date DESC
    LIMIT 5000
  `, [language]);
};

/* ================= FILTER HELPER ================= */

const filterPosts = (posts, condition, limit) => {
  return posts.filter(condition).slice(0, limit);
};

const mapPost = (p) => ({
  title: p.posttitle,
  post_url: p.posttitle_new,
  imagepath: p.imagepath,
  categoryurl: p.category_url
});

/* ================= HOMEPAGE ================= */

app.post("/:lang/homepage", async (req, res) => {
  try {
    const lang = req.params.lang || "en";
    const cacheKey = home_${lang};

    if (cache.has(cacheKey)) {
      return res.json(cache.get(cacheKey));
    }

    const language = langMap[lang] || "English";

    const posts = await getAllPosts(language);

    if (!posts.length) {
      return res.json({ status: 0 });
    }

    /* ================= BUILD SECTIONS ================= */

    const hero = posts.slice(0, 5);
    const trending = posts.slice(0, 10);

    const celebrities = filterPosts(posts,
      p => p.category_url === "celebrities" || (p.categoryname || "").toLowerCase().includes("celebrity"), 12);

    const filmgossip = filterPosts(posts, p => p.category_url === "film-gossip", 8);
    const tvlive = filterPosts(posts, p => p.category_url === "tv-live", 8);
    const moviereview = filterPosts(posts, p => p.category_url === "movie-review", 8);
    const biggboss = filterPosts(posts, p => (p.hashtag || "").toLowerCase().includes("biggboss"), 8);
    const fashion = filterPosts(posts, p => p.category_url === "fashion", 8);
    const temples = filterPosts(posts, p => (p.hashtag || "").toLowerCase().includes("temples"), 8);
    const music = filterPosts(posts, p => p.category_url === "music", 8);
    const health = filterPosts(posts, p => p.category_url === "health-wellness", 8);
    const trailers = filterPosts(posts, p => p.category_url === "trailers", 8);
    const paparazzi = filterPosts(posts, p => p.category_url === "paparazzi", 8);
    const travel = filterPosts(posts, p => p.category_url === "travel", 8);
    const features = filterPosts(posts, p => p.category_url === "features", 8);
    const techgadgets = filterPosts(posts, p => p.category_url === "tech-gadgets", 8);

    const autoNews = filterPosts(posts,
      p => (p.category_url || "").includes("auto"), 8);

    const sports = filterPosts(posts,
      p => (p.category_url || "").includes("sport"), 8);

    const movies = filterPosts(posts,
      p => (p.category_url || "").includes("movie"), 8);

    /* ================= NAV ================= */

    const navRows = await runQuery(`
      SELECT categoryname, category_url 
      FROM category 
      WHERE category_url IS NOT NULL
      ORDER BY categoryid ASC
    `);

    const navdata = navRows.map(c => ({
      title: c.categoryname,
      url: "/" + c.category_url
    }));

    /* ================= FINAL ================= */

    const homedata = [
      { type: "main-slider", list: hero.map(mapPost) },
      { type: "dark-block", title: "Trending", url: "/trending", list: trending.map(mapPost) },

      { type: "celebrities-circle", title: "Celebrities", url: "/celebrities", list: celebrities.map(mapPost) },

      { type: "light-block", title: "Film Gossip", url: "/film-gossip", list: filmgossip.map(mapPost) },
      { type: "light-block", title: "TV Live", url: "/tvlive", list: tvlive.map(mapPost) },
      { type: "light-block", title: "Movie Review", url: "/movie-review", list: moviereview.map(mapPost) },
      { type: "light-block", title: "Bigg Boss", url: "/biggboss", list: biggboss.map(mapPost) },
      { type: "light-block", title: "Fashion", url: "/fashion", list: fashion.map(mapPost) },
      { type: "light-block", title: "Temples", url: "/temples", list: temples.map(mapPost) },
      { type: "light-block", title: "Music", url: "/music", list: music.map(mapPost) },
      { type: "light-block", title: "Health", url: "/health", list: health.map(mapPost) },
      { type: "light-block", title: "Trailers", url: "/trailers", list: trailers.map(mapPost) },
      { type: "light-block", title: "Paparazzi", url: "/paparazzi", list: paparazzi.map(mapPost) },
      { type: "light-block", title: "Travel", url: "/travel", list: travel.map(mapPost) },
      { type: "light-block", title: "Features", url: "/features", list: features.map(mapPost) },
      { type: "light-block", title: "Tech Gadgets", url: "/tech-gadgets", list: techgadgets.map(mapPost) },

      { type: "number-slider", title: "Auto News", url: "/auto-news", list: autoNews.map(mapPost) },
      { type: "number-slider", title: "Sports", url: "/sports", list: sports.map(mapPost) },

      { type: "light-block", title: "Movies", url: "/movies", list: movies.map(mapPost) }
    ];

    const response = {
      status: 1,
      data: {
        metadata: {
          title: "Mobile Masala",
          description: "Latest News"
        },
        navdata,
        homedata
      }
    };

    cache.set(cacheKey, response);

    res.json(response);

  } catch (err) {
    console.error("❌ ERROR:", err.message);
    res.status(500).json({ status: 0 });
  }
});

/* ================= START ================= */
/* ================= ARTICLE API ================= */

const createSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

/* ================= ARTICLE API ================= */


app.post("/:lang/article", async (req, res) => {
  try {
    const { articlename } = req.body;
    const lang = (req.params.lang || "en").toLowerCase();

    if (!articlename) {
      return res.status(400).json({ status: 0, message: "articlename required" });
    }

    /* ================= CLEAN SLUG ================= */
    const cleanSlug = (text = "") =>
      text.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-");

    const slug = cleanSlug(articlename);

    /* ================= LANGUAGE ================= */
    const langMap = {
      en: "English",
      tl: "Telugu",
      hi: "Hindi"
    };

    const language = langMap[lang] || "English";

    /* =========================================================
       ✅ 1. PHOTO STORIES (FIRST PRIORITY)
    ========================================================= */

    let story = null;

    // 👉 Try by ID
    if (!isNaN(articlename)) {
      const byId = await runQuery(`
        SELECT storyid, storytitle, storytitle_new
        FROM v_stories
        WHERE storyid = ?
        LIMIT 1
      `, [articlename]);

      if (byId.length > 0) story = byId[0];
    }

    // 👉 Try by slug
    if (!story) {
      const bySlug = await runQuery(`
        SELECT storyid, storytitle, storytitle_new
        FROM v_stories
        WHERE LOWER(storytitle_new) = ?
        LIMIT 1
      `, [slug]);

      if (bySlug.length > 0) story = bySlug[0];
    }

    // 👉 IF STORY FOUND → RETURN AMP DATA
    if (story) {

      const imagesRows = await runQuery(`
        SELECT 
          imagelink_new AS image,
          storytitle AS title
        FROM v_stories
        WHERE storyid = ?
      `, [story.storyid]);

      if (!imagesRows.length) {
        return res.json({ status: 0 });
      }

      // 👉 NEXT STORY (same as PHP logic)
      const nextStory = await runQuery(`
        SELECT storytitle_new
        FROM v_stories
        WHERE storyid < ?
        ORDER BY storyid DESC
        LIMIT 1
      `, [story.storyid]);

      const nextarticalurl =
        nextStory.length > 0 ? nextStory[0].storytitle_new : 0;

      return res.json({
        status: 1,
        data: {
          metadata: {
            title: story.storytitle,
            description: story.storytitle
          },
          articledata: {
            postid: story.storyid,
            title: story.storytitle,

            // ✅ MULTIPLE IMAGES FIX
            images: imagesRows.map(row => ({
              image: row.image,
              title: row.title
            })),

            nextarticalurl
          }
        }
      });
    }

    /* =========================================================
       ✅ 2. VIDEO (PAPARAZZI)
    ========================================================= */

    let articleRows = await runQuery(`
      SELECT 
        postid, posttitle, posttitle_new, description,
        imagepath, videopath, published_date, hitcount, cat_type
      FROM paparazzi_post
      WHERE LOWER(posttitle_new) = ?
        AND status = 'Publish'
        AND (language = ? OR language IS NULL OR language = '')
      LIMIT 1
    `, [slug, language]);

    let isVideoContent = articleRows.length > 0;

    /* =========================================================
       ✅ 3. NORMAL ARTICLE
    ========================================================= */

    if (!articleRows.length) {
      articleRows = await runQuery(`
        SELECT 
          p.postid, p.posttitle, p.posttitle_new, p.description,
          p.imagepath, p.published_date, p.hitcount, p.categoryid,
          c.categoryname, c.category_url
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE LOWER(p.posttitle_new) = ?
          AND p.status = 'Publish'
          AND (p.language = ? OR p.language IS NULL OR p.language = '')
        LIMIT 1
      `, [slug, language]);
    }

    if (!articleRows.length) {
      return res.json({ status: 0 });
    }

    const a = articleRows[0];

    /* ================= MAIN ARTICLE ================= */

    const articledata = {
      postid: a.postid,
      title: a.posttitle,
      description: a.description,
      image: a.imagepath,
      date: a.published_date,
      views: a.hitcount || 0,
      categorytitle: isVideoContent
        ? capitalize(a.cat_type)
        : a.categoryname,
      categoryurl: isVideoContent
        ? (a.cat_type || "").toLowerCase()
        : (a.category_url || "").toLowerCase(),
      articleurl: a.posttitle_new,
      video: isVideoContent ? a.videopath : null
    };

    /* ================= RESPONSE ================= */

    res.json({
      status: 1,
      data: {
        metadata: {
          title: articledata.title,
          description: articledata.title
        },
        articledata
      }
    });

  } catch (err) {
    console.error("❌ ARTICLE ERROR:", err.message);
    res.status(500).json({ status: 0 });
  }
});app.post("/:lang/article", async (req, res) => {
  try {
    const { articlename, storyid } = req.body;
    const lang = (req.params.lang || "en").toLowerCase();

    const id = storyid || articlename;

    if (!id) {
      return res.status(400).json({ status: 0, message: "id required" });
    }

    /* ================= LANGUAGE ================= */
    const langMap = {
      en: "English",
      tl: "Telugu",
      hi: "Hindi"
    };

    const language = langMap[lang] || "English";

    /* ================= CLEAN SLUG ================= */
    const cleanSlug = (text = "") =>
      text.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-");

    const slug = cleanSlug(articlename || "");

    /* =========================================================
       ✅ 1. PHOTO STORIES (FIRST PRIORITY 🔥)
    ========================================================= */

    let story = null;

    // 👉 Try by ID
    if (!isNaN(id)) {
      const byId = await runQuery(`
        SELECT storyid, storytitle
        FROM v_stories
        WHERE storyid = ?
        LIMIT 1
      `, [id]);

      if (byId.length > 0) story = byId[0];
    }

    // 👉 Try by slug
    if (!story && articlename) {
      const bySlug = await runQuery(`
        SELECT storyid, storytitle
        FROM v_stories
        WHERE LOWER(storytitle_new) = ?
        LIMIT 1
      `, [slug]);

      if (bySlug.length > 0) story = bySlug[0];
    }

    // ✅ IF STORY FOUND → RETURN MULTIPLE IMAGES
    if (story) {

      const imagesRows = await runQuery(`
        SELECT 
          t_imagelink_new AS image,
          t_description AS title
        FROM visual_stories_images
        WHERE postid = ?
          AND t_status = 'Active'
        ORDER BY imageid ASC
      `, [story.storyid]);

      if (!imagesRows.length) {
        return res.json({ status: 0 });
      }

      const nextStory = await runQuery(`
        SELECT storyid
        FROM v_stories
        WHERE storyid < ?
        ORDER BY storyid DESC
        LIMIT 1
      `, [story.storyid]);

      const nextarticalurl =
        nextStory.length > 0 ? nextStory[0].storyid : 0;

      return res.json({
        status: 1,
        data: {
          metadata: {
            title: story.storytitle,
            description: story.storytitle
          },
          articledata: {
            postid: story.storyid,
            title: story.storytitle,
            images: imagesRows,   // ✅ ALL IMAGES
            nextarticalurl
          }
        }
      });
    }

    /* =========================================================
       ✅ 2. VIDEO (PAPARAZZI)
    ========================================================= */

    let articleRows = await runQuery(`
      SELECT 
        postid, posttitle, posttitle_new, description,
        imagepath, videopath, published_date, hitcount, cat_type
      FROM paparazzi_post
      WHERE LOWER(posttitle_new) = ?
        AND status = 'Publish'
        AND (language = ? OR language IS NULL OR language = '')
      LIMIT 1
    `, [slug, language]);

    let isVideoContent = articleRows.length > 0;

    /* =========================================================
       ✅ 3. NORMAL ARTICLE
    ========================================================= */

    if (!articleRows.length) {
      articleRows = await runQuery(`
        SELECT 
          p.postid, p.posttitle, p.posttitle_new, p.description,
          p.imagepath, p.published_date, p.hitcount, p.categoryid,
          c.categoryname, c.category_url
        FROM post p
        LEFT JOIN category c ON p.categoryid = c.categoryid
        WHERE LOWER(p.posttitle_new) = ?
          AND p.status = 'Publish'
          AND (p.language = ? OR p.language IS NULL OR p.language = '')
        LIMIT 1
      `, [slug, language]);
    }

    if (!articleRows.length) {
      return res.json({ status: 0 });
    }

    const a = articleRows[0];

    const articledata = {
      postid: a.postid,
      title: a.posttitle,
      description: a.description,
      image: a.imagepath,
      date: a.published_date,
      views: a.hitcount || 0,
      categorytitle: isVideoContent
        ? capitalize(a.cat_type)
        : a.categoryname,
      categoryurl: isVideoContent
        ? (a.cat_type || "").toLowerCase()
        : (a.category_url || "").toLowerCase(),
      articleurl: a.posttitle_new,
      video: isVideoContent ? a.videopath : null
    };

    return res.json({
      status: 1,
      data: {
        metadata: {
          title: articledata.title,
          description: articledata.title
        },
        articledata
      }
    });

  } catch (err) {
    console.error("❌ ARTICLE ERROR:", err.message);
    res.status(500).json({ status: 0 });
  }
});
/* ================= HELPER ================= */
const capitalize = (str = "") =>
  str.charAt(0).toUpperCase() + str.slice(1);

/* ================= START ================= */

app.post("/:lang/categorypage", async (req, res) => {
  try {
    /* ================= INPUT ================= */
    const langParam = (req.params.lang || "en").toLowerCase();
    const rawName = req.body?.name || req.query?.name;
    const page = parseInt(req.body?.page || req.query?.page || 1);

    if (!rawName) {
      return res.json({ status: 0, message: "Category required" });
    }

    /* ================= CLEAN SLUG ================= */
const name = (rawName || "")
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9-]/g, "-")
  .replace(/-+/g, "-");

      
const slugFixMap = {
  "tech-gadets": "tech-gadgets",
  "techgadets": "tech-gadgets",
  "tech&gadgets": "tech-gadgets",
  "film-events": "film-events",
  "rj-suneetha": "rj-suneetha-kaburulu"
};

const fixedName = slugFixMap[name] || name;
    /* ================= LANGUAGE ================= */
    const langMap = {
      en: "English",
      tl: "Telugu",
      hi: "Hindi",
      ta: "Tamil"
    };

    const language = langMap[langParam] || "English";

    const limit = 24;
    const offset = (page - 1) * limit;

    let posts = [];
    let total = 0;

    /* =========================================================
       ✅ CATEGORY SOURCE CONFIG
    ========================================================= */
    const paparazziMap = {
      "paparazzi": "Paparazzi",
      "numerology": "Numerology",
      "trailers": "Trailers",
      "rj-suneetha-kaburulu": "RJ Suneetha",
      "film-events": "Paparazzi"
    };

    /* =========================================================
       ✅ PHOTO STORIES
    ========================================================= */
  if (name === "photo-stories") {

  const rows = await runQuery(`
    SELECT 
      storyid AS postid,
      storytitle AS title,
      storytitle_new AS articleurl,
      imagelink_new AS image,
      language
    FROM v_stories
    WHERE cat_type = 'visualstories'
      AND (
        LOWER(language) = LOWER(?) 
        OR language IS NULL 
        OR language = ''
      )
    ORDER BY storyid DESC
    LIMIT ? OFFSET ?
  `, [language, limit, offset]);

  const count = await runQuery(`
    SELECT COUNT(*) as total 
    FROM v_stories 
    WHERE cat_type = 'visualstories'
      AND (
        LOWER(language) = LOWER(?) 
        OR language IS NULL 
        OR language = ''
      )
  `, [language]);

  total = count[0]?.total || 0;

  posts = rows.map(p => ({
    postid: p.postid,
    title: p.title,              // ✅ correct title
    articleurl: p.articleurl,   // ✅ slug
    image: p.image,
    categorytitle: "Photo Stories",
    categoryurl: "photo-stories"
  }));
}

    /* =========================================================
       ✅ PAPARAZZI / VIDEO CATEGORIES
    ========================================================= */
    else if (paparazziMap[name]) {

      const catType = paparazziMap[name];

      const rows = await runQuery(`
        SELECT 
          postid,
          posttitle AS title,
          imagepath AS image,
          videopath,
          posttitle_new AS articleurl,
          published_date
        FROM paparazzi_post
        WHERE LOWER(cat_type) = LOWER(?)
          AND status = 'Publish'
          AND (
            LOWER(language) = LOWER(?) 
            OR language IS NULL 
            OR language = ''
          )
        ORDER BY published_date DESC
        LIMIT ? OFFSET ?
      `, [catType, language, limit, offset]);

      const count = await runQuery(`
        SELECT COUNT(*) as total
        FROM paparazzi_post
        WHERE LOWER(cat_type) = LOWER(?)
          AND status = 'Publish'
          AND (
            LOWER(language) = LOWER(?) 
            OR language IS NULL 
            OR language = ''
          )
      `, [catType, language]);

      total = count[0]?.total || 0;

      posts = rows.map(p => ({
        postid: p.postid,
        title: p.title,
        articleurl: p.articleurl,
        image: p.image,
        video: p.videopath,
        categorytitle: catType,
        categoryurl: name
      }));
    }

    /* =========================================================
       ✅ NORMAL CATEGORY (POST TABLE)
    ========================================================= */
  else {

  const rows = await runQuery(`
    SELECT 
      p.postid,
      p.posttitle AS title,
      p.posttitle_new AS articleurl,
      p.imagepath AS image,
      c.categoryname,
      c.category_url
    FROM post p
    LEFT JOIN category c ON p.categoryid = c.categoryid
    WHERE LOWER(c.category_url) = LOWER(?)
      AND p.status = 'Publish'
      AND (
        LOWER(p.language) = LOWER(?) 
        OR p.language IS NULL 
        OR p.language = ''
      )
    ORDER BY p.published_date DESC
    LIMIT ? OFFSET ?
  `, [fixedName, language, limit, offset]);

  const count = await runQuery(`
    SELECT COUNT(*) as total
    FROM post p
    LEFT JOIN category c ON p.categoryid = c.categoryid
    WHERE LOWER(c.category_url) = LOWER(?)
      AND p.status = 'Publish'
      AND (
        LOWER(p.language) = LOWER(?) 
        OR p.language IS NULL 
        OR p.language = ''
      )
  `, [name, language]);

  total = count[0]?.total || 0;

  posts = rows.map(p => ({
    postid: p.postid,
    title: p.title,
    articleurl: p.articleurl,
    image: p.image,
    categorytitle: p.categoryname,
    categoryurl: p.category_url
  }));
}

    /* =========================================================
       ✅ GROUP (UI FORMAT)
    ========================================================= */
    const categorydata = [];
    for (let i = 0; i < posts.length; i += 4) {
      categorydata.push(posts.slice(i, i + 4));
    }

    /* =========================================================
       ✅ PAGINATION
    ========================================================= */
    const totalPages = Math.ceil(total / limit);
    const paginationurls = [];

    if (page > 1) paginationurls.push({ "<<": page - 1 });

    for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) {
      paginationurls.push({ [i]: i });
    }

    if (page < totalPages) paginationurls.push({ ">>": page + 1 });

    /* =========================================================
       ✅ RESPONSE
    ========================================================= */
    res.json({
      status: 1,
      data: {
        metadata: {
          title: ${name} - Mobile Masala,
          description: Latest ${name} news
        },
        pagetitle: name,
        categorydata,
        pagination: {
          paginationnumber: page,
          paginationurls
        }
      }
    });

  } catch (err) {
    console.error("❌ CATEGORY ERROR:", err);
    res.status(500).json({ status: 0 });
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
    , [%${name}%, `%${name}%, limit, offset]);

    const [countRows] = await runQuery(`
      SELECT COUNT(*) as total 
      FROM post p
      WHERE (p.posttitle LIKE ? OR p.description LIKE ?)
        AND p.status = 'Publish'
    , [%${name}%, `%${name}%]);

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
        metadata: { title: Search: ${name} },
        pagetitle: Search Results for "${name}",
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