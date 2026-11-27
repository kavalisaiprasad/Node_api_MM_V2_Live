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

 const mapPost = (p, type = "article") => ({
  title: p.posttitle || "",
  articleurl: p.posttitle_new || "",
  image: p.imagepath || "",
  categoryurl: type === "video" ? "numerology" : (p.category_url || ""),
  video: p.videopath || null,
  type
});

    /* ================= CONTENT ================= */

    const hero = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p 
      LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' 
      ORDER BY p.published_date DESC LIMIT 5
    `);

    const trending = await runQuery(`
      SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url 
      FROM post p 
      LEFT JOIN category c ON p.categoryid = c.categoryid 
      WHERE p.status = 'Publish' 
      ORDER BY p.published_date DESC LIMIT 10
    `);

    /* ================= CATEGORY BLOCKS ================= */

const numerology = await runQuery(`
  SELECT 
    posttitle,
    posttitle_new,
    imagepath,
    videopath
  FROM paparazzi_post
  WHERE status = 'Publish'
    AND cat_type = 'numerology'
    AND language = 'English'
  ORDER BY published_date DESC
  LIMIT 6
`);


const movies = await runQuery(`
  SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url
  FROM post p 
  LEFT JOIN category c ON p.categoryid = c.categoryid
  WHERE p.status = 'Publish' 
    AND c.category_url LIKE '%movie%'
  ORDER BY p.published_date DESC LIMIT 8
`);

const fashion = await runQuery(`
  SELECT p.posttitle, p.posttitle_new, p.imagepath, c.category_url
  FROM post p 
  LEFT JOIN category c ON p.categoryid = c.categoryid
  WHERE p.status = 'Publish' 
    AND c.category_url = 'fashion'
  ORDER BY p.published_date DESC LIMIT 8
`);
    

    /* ================= NAV DATA (FIXED) ================= */

    const rawNav = await runQuery(`
      SELECT 
        categoryid,
        categoryname AS title,
        category_url,
        category_group_id
      FROM category
      WHERE category_url IS NOT NULL
      AND language IN (0,1)   -- adjust if needed
      ORDER BY category_group_id, categoryname
    `);

    // Group names (custom — you can change)
    const groupNames = {
      1: "Entertainment",
      2: "Celebrity",
      3: "Gallery",
      4: "Lifestyle",
      5: "Sports",
      6: "Features"
    };

    // Attach group name
    const enrichedNav = rawNav.map(item => ({
      ...item,
      group_name: groupNames[item.category_group_id] || item.title
    }));

    const navdata = buildMenu(enrichedNav);

    /* ================= FINAL RESPONSE ================= */

   const homedata = [
  { type: "main-slider", list: hero.map(mapPost) },

  { type: "dark-block", title: "Trending", url: "/trending", list: trending.map(mapPost) },

  {
    type: "numerology-block",
    title: "Numerology",
    url: "/numerology",
    list: numerology.map(p => mapPost(p, "video"))
  },
  { type: "light-block", title: "Movies", url: "/movies", list: movies.map(mapPost) },

  { type: "dark-block", title: "Fashion", url: "/fashion", list: fashion.map(mapPost) },
];

    res.json({
      status: 1,
      data: {
        metadata: {
          title: "Mobile Masala",
          description: "Latest Entertainment News"
        },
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

app.post("/article", async (req, res) => {
  try {
    const { articlename } = req.body;

    if (!articlename) {
      return res.json({ status: 0 });
    }

    /* ================= GET MAIN ARTICLE ================= */

    const articleRows = await runQuery(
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
        p.language,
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

    if (articleRows.length === 0) {
      return res.json({ status: 0 });
    }

    const a = articleRows[0];

    /* ================= MAIN ARTICLE DATA ================= */

    const articleData = {
      postid: a.postid,
      title: a.posttitle,
      description: a.description,
      image: a.imagepath,
      date: a.published_date,
      views: a.hitcount,
      categorytitle: a.categoryname,
      categoryurl: a.category_url,
      articleurl: a.posttitle_new
    };

    /* ================= RELATED ARTICLES ================= */
    // Same category, exclude current article

    const relatedRows = await runQuery(
      `
      SELECT 
        postid,
        posttitle,
        posttitle_new,
        imagepath
      FROM post
      WHERE categoryid = ?
        AND postid != ?
        AND status = 'Publish'
      ORDER BY published_date DESC
      LIMIT 8
      `,
      [a.categoryid, a.postid]
    );

    const relatedarticledata = relatedRows.map(p => ({
      id: p.postid,
      title: p.posttitle,
      articleurl: p.posttitle_new,
      image: p.imagepath
    }));

    /* ================= TRENDING ARTICLES ================= */
    // Latest or highest views

    const trendingRows = await runQuery(
      `
      SELECT 
        postid,
        posttitle,
        posttitle_new,
        imagepath
      FROM post
      WHERE status = 'Publish'
      ORDER BY published_date DESC
      LIMIT 8
      `
    );

    const categoryarticle = trendingRows.map(p => ({
      id: p.postid,
      title: p.posttitle,
      articleurl: p.posttitle_new,
      image: p.imagepath
    }));

    /* ================= RESPONSE ================= */

    res.json({
      status: 1,
      data: {
        metadata: {
          title: a.posttitle,
          description: a.posttitle
        },
        articledata: articleData,
        relatedarticledata,   // ✅ NOW FILLED
        categoryarticle,      // ✅ NOW FILLED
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
    res.status(500).json({ status: 0 });
  }
});

/* ================= START ================= */

/* ================= CATEGORY PAGE API - LANGUAGE FIXED (String-based) ================= */
app.post("/:lang/categorypage", async (req, res) => {
  try {
    const langParam = (req.params.lang || "en").toLowerCase();
    const name = req.body?.name || req.query?.name;
    const page = parseInt(req.body?.page || req.query?.page || 1);

    if (!name) {
      return res.json({ status: 0, message: "Category name is required" });
    }

    // ✅ Language Mapping (String values as stored in DB)
    const langMap = {
      en: "English",
      te: "Telugu",
      ta: "Tamil",
      hi: "Hindi"
    };

    const languageName = langMap[langParam] || "English";

    const limit = 24;        // Change to 16 or 20 if you want more cards per page
    const offset = (page - 1) * limit;

    console.log(`[DEBUG] Category: ${name}, Lang: ${langParam} → "${languageName}", Page: ${page}`);

    /* ================= FETCH POSTS WITH LANGUAGE FILTER ================= */
   const posts = await runQuery(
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

    /* ================= COUNT TOTAL ================= */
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

    const total = countRows[0]?.total || 0;
    const totalPages = Math.ceil(total / limit);

    console.log(`[DEBUG] Found ${posts.length} posts (Total: ${total}) for language "${languageName}"`);

    /* ================= FORMAT POSTS ================= */
    const formattedPosts = posts.map(p => ({
      postid: p.postid,
      title: p.posttitle,
      articleurl: p.posttitle_new,
      image: p.imagepath,
      categorytitle: p.categoryname,
      categoryurl: p.category_url
    }));

    /* Group into rows of 4 (so 4 cards per row on lg screens) */
    const categorydata = [];
    for (let i = 0; i < formattedPosts.length; i += 4) {
      categorydata.push(formattedPosts.slice(i, i + 4));
    }

    /* ================= PAGINATION ================= */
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