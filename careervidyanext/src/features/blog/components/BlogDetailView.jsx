"use client";

import Image from "next/image";
import Link from "next/link";

import BlogHeader from "@/app/layout/BlogHeader.jsx";
import Footer from "@/app/layout/Footer.jsx";
import Blogget from "@/app/components/Blogget.jsx";

import { useBlogDetail } from "../hooks/useBlogDetail.js";
import { estimateReadingTime } from "../services/blogService.js";
import { cleanEditorHtml } from "../utils/blocksToHtml.js";
import "./blog-content.css";

const safeImage = (url) => url || "/placeholder.jpg";

/* =========================================================
   RICH HTML CONTENT
   - Normal words stay intact
   - Long URLs/strings can wrap when required
   - No word-break: break-all
   - No overflow-wrap: anywhere
========================================================= */

const RichTextContent = ({
  html,
  className = "",
  style = {},
}) => {
  if (!html) return null;

  return (
    <div
      style={style}
      className={`
        w-full
        max-w-full
        min-w-0

        whitespace-normal
        break-words
        [overflow-wrap:break-word]
        [word-break:normal]

        [&_p]:max-w-full
        [&_p]:whitespace-normal
        [&_p]:break-words
        [&_p]:[overflow-wrap:break-word]
        [&_p]:[word-break:normal]

        [&_div]:max-w-full
        [&_div]:whitespace-normal
        [&_div]:break-words
        [&_div]:[overflow-wrap:break-word]
        [&_div]:[word-break:normal]

        [&_span]:whitespace-normal
        [&_span]:break-words
        [&_span]:[overflow-wrap:break-word]
        [&_span]:[word-break:normal]

        [&_strong]:font-bold
        [&_b]:font-bold

        [&_a]:text-blue-600
        [&_a]:underline
        [&_a]:font-medium
        [&_a]:break-words
        [&_a]:[overflow-wrap:break-word]
        [&_a]:[word-break:normal]
        hover:[&_a]:text-blue-800

        [&_ul]:list-disc
        [&_ul]:pl-6
        [&_ul]:mb-4

        [&_ol]:list-decimal
        [&_ol]:pl-6
        [&_ol]:mb-4

        [&_li]:whitespace-normal
        [&_li]:break-words
        [&_li]:[overflow-wrap:break-word]
        [&_li]:[word-break:normal]

        [&_h1]:font-bold
        [&_h2]:font-bold
        [&_h3]:font-bold
        [&_h4]:font-bold
        [&_h5]:font-bold
        [&_h6]:font-bold

        [&_img]:block
        [&_img]:max-w-full
        [&_img]:h-auto
        [&_img]:rounded-xl
        [&_img]:mx-auto

        [&_video]:block
        [&_video]:w-full
        [&_video]:max-w-full
        [&_video]:h-auto
        [&_video]:rounded-xl

        [&_iframe]:block
        [&_iframe]:w-full
        [&_iframe]:max-w-full
        [&_iframe]:aspect-video
        [&_iframe]:min-h-[220px]
        [&_iframe]:rounded-xl

        [&_pre]:max-w-full
        [&_pre]:overflow-x-auto
        [&_pre]:whitespace-pre-wrap

        [&_code]:whitespace-pre-wrap

        ${className}
      `}
      dangerouslySetInnerHTML={{ __html: cleanEditorHtml(html) }}
    />
  );
};

/* =========================================================
   BLOG DETAIL VIEW
========================================================= */

/** @param {{ slug: string, initialBlog: object }} props */
export default function BlogDetailView({
  slug,
  initialBlog,
  catalogLinks, // related courses / universities (catalog), shown above the footer
}) {
  const { data } = useBlogDetail(slug, {
    success: true,
    data: initialBlog,
  });

  const blog = data?.data || initialBlog;

  if (!blog) return null;

  const readingTime = estimateReadingTime(blog.content);

  return (
    <>
      <BlogHeader />

      {/* =====================================================
          PAGE
      ====================================================== */}
      <div className="w-full bg-[#f8fafc]">
        <div
          className="
            max-w-[1500px]
            mx-auto
            px-4
            sm:px-6
            lg:px-8
            py-6
            md:py-10
          "
        >
          {/* =================================================
              MAIN GRID
          ================================================== */}
          <div
            className="
              grid
              grid-cols-1
              lg:grid-cols-12
              gap-6
              lg:gap-8
              items-start
            "
          >
            {/* =================================================
                LEFT BLOG
            ================================================== */}
            <main className="lg:col-span-8 min-w-0">
              <article
                className="
                  w-full
                  min-w-0
                  bg-white
                  rounded-2xl
                  border
                  border-slate-200
                  shadow-sm
                  overflow-hidden
                "
              >
                {/* =================================================
                    ARTICLE HEADER
                ================================================== */}
                <div
                  className="
                    p-5
                    sm:p-7
                    md:p-8
                    min-w-0
                  "
                >
                  {/* CATEGORY */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {blog.category && (
                      <span
                        className="
                          inline-flex
                          items-center
                          bg-blue-50
                          text-blue-700
                          border
                          border-blue-100
                          px-3
                          py-1.5
                          rounded-full
                          text-xs
                          font-bold
                          uppercase
                          tracking-wide
                        "
                      >
                        {blog.category}
                      </span>
                    )}

                    {blog.is_verified && (
                      <span
                        className="
                          inline-flex
                          items-center
                          gap-1
                          text-green-600
                          bg-green-50
                          border
                          border-green-100
                          px-3
                          py-1.5
                          rounded-full
                          text-xs
                          font-semibold
                        "
                      >
                        ✓ Verified
                      </span>
                    )}
                  </div>

                  {/* TITLE */}
                  <h1
                    className="
                      text-2xl
                      sm:text-3xl
                      md:text-4xl
                      lg:text-[42px]
                      font-extrabold
                      leading-[1.15]
                      tracking-tight
                      text-slate-900

                      whitespace-normal
                      break-words
                      [overflow-wrap:break-word]
                      [word-break:normal]
                    "
                  >
                    {blog.title}
                  </h1>

                  {/* META */}
                  <div
                    className="
                      mt-5
                      flex
                      flex-wrap
                      items-center
                      gap-x-4
                      gap-y-2
                      text-xs
                      sm:text-sm
                      text-slate-500
                    "
                  >
                    {blog.createdAt && (
                      <span>
                        Published{" "}
                        <strong className="text-slate-700">
                          {new Date(
                            blog.createdAt
                          ).toDateString()}
                        </strong>
                      </span>
                    )}

                    {blog.updatedAt && (
                      <span>
                        Updated{" "}
                        <strong className="text-slate-700">
                          {new Date(
                            blog.updatedAt
                          ).toDateString()}
                        </strong>
                      </span>
                    )}

                    <span>
                      <strong className="text-slate-700">
                        {readingTime}
                      </strong>{" "}
                      min read
                    </span>

                    <span
                      className="
                        bg-slate-100
                        text-slate-600
                        px-2.5
                        py-1
                        rounded-md
                        font-medium
                      "
                    >
                      {blog.reads || 0} Reads
                    </span>
                  </div>
                </div>

                {/* =================================================
                    MAIN BLOG IMAGE
                ================================================== */}
                <div className="px-4 sm:px-6 md:px-8">
                  <div
                    className="
                      relative
                      w-full
                      aspect-[16/9]
                      rounded-xl
                      overflow-hidden
                      bg-slate-100
                      border
                      border-slate-100
                    "
                  >
                    <Image
                      src={safeImage(blog.image?.url)}
                      alt={blog.title || "Blog image"}
                      fill
                      priority
                      sizes="
                        (max-width: 640px) 100vw,
                        (max-width: 1024px) 75vw,
                        900px
                      "
                      className="object-cover"
                    />
                  </div>
                </div>

                {/* =================================================
                    BLOG CONTENT
                ================================================== */}
                <div
                  className="
                    p-5
                    sm:p-7
                    md:p-8
                    min-w-0
                  "
                >
                  <div
                    className="
                      w-full
                      max-w-full
                      min-w-0
                      space-y-7
                    "
                  >
                    {blog.content?.map((block, i) => {
                      if (!block) return null;

                      /* ===========================================
                         FULL POST (single rich-text body from the editor)
                      ============================================ */
                      if (block.type === "html") {
                        return (
                          <div
                            key={i}
                            className="cv-blog-content"
                            dangerouslySetInnerHTML={{ __html: cleanEditorHtml(block.text) }}
                          />
                        );
                      }

                      /* ===========================================
                         HEADING
                      ============================================ */
                      if (block.type === "heading") {
                        const level = Math.min(
                          Math.max(
                            Number(block.level) || 2,
                            1
                          ),
                          6
                        );

                        const Tag = `h${level}`;

                        return (
                          <Tag
                            key={i}
                            style={{
                              color: block.color,
                              textAlign: block.align,
                            }}
                            className="
                              font-extrabold
                              leading-tight
                              text-slate-900

                              whitespace-normal
                              break-words
                              [overflow-wrap:break-word]
                              [word-break:normal]

                              text-xl
                              sm:text-2xl
                              md:text-3xl
                              pt-2
                            "
                          >
                            {block.text}
                          </Tag>
                        );
                      }

                      /* ===========================================
                         PARAGRAPH
                      ============================================ */
                      if (block.type === "paragraph") {
                        return (
                          <RichTextContent
                            key={i}
                            html={block.text}
                            style={{
                              color:
                                block.color ||
                                undefined,
                              textAlign:
                                block.align ||
                                undefined,
                            }}
                            className="
                              text-[16px]
                              sm:text-[17px]
                              md:text-[18px]
                              leading-[1.85]
                            "
                          />
                        );
                      }

                      /* ===========================================
                         BULLET LIST
                      ============================================ */
                      if (block.type === "list") {
                        return (
                          <ul
                            key={i}
                            className="
                              list-disc
                              pl-6
                              sm:pl-7
                              space-y-3

                              text-slate-700
                              text-base
                              sm:text-lg
                              leading-relaxed

                              whitespace-normal
                              break-words
                              [overflow-wrap:break-word]
                              [word-break:normal]
                            "
                          >
                            {block.list_items?.map(
                              (li, index) => (
                                <li
                                  key={index}
                                  className="
                                    pl-1
                                    whitespace-normal
                                    break-words
                                    [overflow-wrap:break-word]
                                    [word-break:normal]
                                  "
                                >
                                  <RichTextContent
                                    html={li}
                                    className="
                                      inline
                                      text-base
                                      sm:text-lg
                                    "
                                  />
                                </li>
                              )
                            )}
                          </ul>
                        );
                      }

                      /* ===========================================
                         NUMBERED LIST
                      ============================================ */
                      if (
                        block.type === "number_list"
                      ) {
                        return (
                          <ol
                            key={i}
                            className="
                              list-decimal
                              pl-6
                              sm:pl-7
                              space-y-3

                              text-slate-700
                              text-base
                              sm:text-lg
                              leading-relaxed

                              whitespace-normal
                              break-words
                              [overflow-wrap:break-word]
                              [word-break:normal]
                            "
                          >
                            {block.list_items?.map(
                              (li, index) => (
                                <li
                                  key={index}
                                  className="
                                    pl-1
                                    whitespace-normal
                                    break-words
                                    [overflow-wrap:break-word]
                                    [word-break:normal]
                                  "
                                >
                                  <RichTextContent
                                    html={li}
                                    className="
                                      inline
                                      text-base
                                      sm:text-lg
                                    "
                                  />
                                </li>
                              )
                            )}
                          </ol>
                        );
                      }

                      /* ===========================================
                         IMAGE BLOCK
                      ============================================ */
                      if (block.type === "image") {
                        return (
                          <figure
                            key={i}
                            className="
                              w-full
                              max-w-full
                              min-w-0
                            "
                          >
                            <div
                              className="
                                w-full
                                max-w-full
                                overflow-hidden
                                rounded-xl
                                bg-slate-50
                                border
                                border-slate-100
                              "
                            >
                              <img
                                src={safeImage(
                                  block.media?.url
                                )}
                                alt={
                                  block.media?.caption ||
                                  "Blog image"
                                }
                                className="
                                  block
                                  w-full
                                  h-auto
                                  max-w-full
                                  object-contain
                                "
                              />
                            </div>

                            {block.media?.caption && (
                              <figcaption
                                className="
                                  text-center
                                  text-sm
                                  text-slate-500
                                  mt-2
                                  italic

                                  whitespace-normal
                                  break-words
                                  [overflow-wrap:break-word]
                                  [word-break:normal]
                                "
                              >
                                {block.media.caption}
                              </figcaption>
                            )}
                          </figure>
                        );
                      }

                      /* ===========================================
                         VIDEO BLOCK
                      ============================================ */
                      if (block.type === "video") {
                        return (
                          <figure
                            key={i}
                            className="
                              w-full
                              max-w-full
                              min-w-0
                            "
                          >
                            <video
                              controls
                              preload="metadata"
                              src={block.media?.url}
                              className="
                                block
                                w-full
                                max-w-full
                                h-auto
                                rounded-xl
                                shadow-sm
                                bg-black
                              "
                            />

                            {block.media?.caption && (
                              <figcaption
                                className="
                                  text-center
                                  text-sm
                                  text-slate-500
                                  mt-2
                                  italic

                                  whitespace-normal
                                  break-words
                                  [overflow-wrap:break-word]
                                  [word-break:normal]
                                "
                              >
                                {block.media.caption}
                              </figcaption>
                            )}
                          </figure>
                        );
                      }

                      /* ===========================================
                         TABLE BLOCK
                      ============================================ */
                      if (block.type === "table") {
                        return (
                          <div
                            key={i}
                            className="
                              w-full
                              max-w-full
                              overflow-x-auto
                              overflow-y-hidden
                              rounded-xl
                              border
                              border-slate-200
                              shadow-sm
                            "
                          >
                            <table
                              className="
                                w-full
                                min-w-[620px]
                                border-collapse
                                text-sm
                                md:text-base
                              "
                            >
                              <thead>
                                <tr className="bg-slate-100">
                                  {block.table?.headers?.map(
                                    (h, index) => (
                                      <th
                                        key={index}
                                        className="
                                          p-3
                                          md:p-4
                                          border
                                          border-slate-200
                                          text-left
                                          font-bold
                                          text-slate-800
                                          whitespace-normal
                                          break-words
                                        "
                                      >
                                        {h}
                                      </th>
                                    )
                                  )}
                                </tr>
                              </thead>

                              <tbody>
                                {block.table?.rows?.map(
                                  (row, r) => (
                                    <tr
                                      key={r}
                                      className="
                                        odd:bg-white
                                        even:bg-slate-50
                                      "
                                    >
                                      {row.map(
                                        (cell, c) => (
                                          <td
                                            key={c}
                                            className="
                                              p-3
                                              md:p-4
                                              border
                                              border-slate-200
                                              text-slate-700
                                              align-top
                                              whitespace-normal
                                              break-words
                                            "
                                          >
                                            {cell}
                                          </td>
                                        )
                                      )}
                                    </tr>
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        );
                      }

                      /* ===========================================
                         QUOTE
                      ============================================ */
                      if (block.type === "quote") {
                        return (
                          <blockquote
                            key={i}
                            className="
                              border-l-4
                              border-blue-500
                              bg-blue-50
                              rounded-r-xl
                              px-4
                              sm:px-5
                              py-4

                              text-base
                              sm:text-lg
                              italic
                              text-slate-700

                              overflow-hidden
                              whitespace-normal
                              break-words
                              [overflow-wrap:break-word]
                              [word-break:normal]
                            "
                          >
                            <RichTextContent
                              html={block.text}
                              className="text-slate-700"
                            />
                          </blockquote>
                        );
                      }

                      /* ===========================================
                         CODE BLOCK
                      ============================================ */
                      if (block.type === "code") {
                        return (
                          <pre
                            key={i}
                            className="
                              w-full
                              max-w-full
                              overflow-x-auto
                              rounded-xl
                              bg-slate-950
                              text-green-400
                              p-4
                              sm:p-5
                              text-xs
                              sm:text-sm
                              leading-relaxed
                              font-mono

                              whitespace-pre-wrap
                              break-words
                            "
                          >
                            <code>{block.text}</code>
                          </pre>
                        );
                      }

                      return null;
                    })}
                  </div>
                </div>

                {/* =================================================
                    FAQ
                ================================================== */}
                {blog.faqs?.length > 0 && (
                  <div className="px-5 sm:px-7 md:px-8 pb-8">
                    <section
                      className="
                        bg-slate-50
                        border
                        border-slate-200
                        rounded-2xl
                        p-5
                        md:p-6
                      "
                    >
                      <h2
                        className="
                          text-xl
                          md:text-2xl
                          font-extrabold
                          text-slate-900
                          pb-3
                          border-b
                          border-slate-200
                          whitespace-normal
                          break-words
                        "
                      >
                        Common Questions
                      </h2>

                      <div className="mt-5 space-y-6">
                        {blog.faqs.map((faq, i) => (
                          <div
                            key={i}
                            className="
                              min-w-0
                              max-w-full
                            "
                          >
                            <h3
                              className="
                                flex
                                items-start
                                gap-2
                                text-base
                                md:text-lg
                                font-bold
                                text-slate-800
                                whitespace-normal
                                break-words
                                [overflow-wrap:break-word]
                                [word-break:normal]
                              "
                            >
                              <span className="text-blue-600 flex-shrink-0">
                                Q.
                              </span>

                              <span
                                className="
                                  whitespace-normal
                                  break-words
                                  [overflow-wrap:break-word]
                                  [word-break:normal]
                                "
                              >
                                {faq.question}
                              </span>
                            </h3>

                            <RichTextContent
                              html={faq.answer}
                              className="
                                mt-2
                                text-sm
                                md:text-base
                                leading-relaxed
                                text-slate-600
                                md:pl-6
                              "
                            />
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {/* =================================================
                    AUTHOR
                ================================================== */}
                <div className="px-5 sm:px-7 md:px-8 pb-8">
                  <section
                    className="
                      flex
                      flex-col
                      sm:flex-row
                      items-center
                      sm:items-start
                      gap-5
                      p-5
                      md:p-6
                      bg-white
                      border
                      border-slate-200
                      rounded-2xl
                    "
                  >
                    {/* AUTHOR IMAGE */}
                    <div
                      className="
                        relative
                        w-20
                        h-20
                        rounded-full
                        overflow-hidden
                        flex-shrink-0
                        border-2
                        border-slate-100
                        bg-slate-50
                      "
                    >
                      <Image
                        src={safeImage(
                          blog.author?.profile_img?.url
                        )}
                        alt={
                          blog.author?.name ||
                          "Author"
                        }
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>

                    {/* AUTHOR INFO */}
                    <div
                      className="
                        flex-1
                        min-w-0
                        text-center
                        sm:text-left
                      "
                    >
                      <p
                        className="
                          text-xs
                          font-bold
                          text-blue-600
                          uppercase
                          tracking-widest
                        "
                      >
                        Written By
                      </p>

                      <p
                        className="
                          mt-1
                          text-xl
                          md:text-2xl
                          font-extrabold
                          text-slate-900
                          whitespace-normal
                          break-words
                          [overflow-wrap:break-word]
                          [word-break:normal]
                        "
                      >
                        {blog.author?.name}
                      </p>

                      {(blog.author?.designation ||
                        blog.author?.specialization) && (
                        <p
                          className="
                            mt-1
                            text-sm
                            md:text-base
                            text-slate-500
                            whitespace-normal
                            break-words
                            [overflow-wrap:break-word]
                            [word-break:normal]
                          "
                        >
                          {blog.author?.designation}

                          {blog.author?.designation &&
                            blog.author?.specialization &&
                            " • "}

                          {blog.author?.specialization}
                        </p>
                      )}

                      {blog.author?.description && (
                        <RichTextContent
                          html={
                            blog.author.description
                          }
                          className="
                            mt-3
                            text-sm
                            md:text-base
                            leading-relaxed
                            text-slate-600
                          "
                        />
                      )}
                    </div>
                  </section>
                </div>

                {/* =================================================
                    CONTINUE EXPLORING
                ================================================== */}
                <div className="px-5 sm:px-7 md:px-8 pb-8">
                  <div
                    className="
                      flex
                      flex-col
                      sm:flex-row
                      sm:flex-wrap
                      gap-3
                      p-4
                      md:p-5
                      bg-slate-50
                      border
                      border-slate-200
                      rounded-2xl
                    "
                  >
                    <Link
                      href="/blog"
                      className="
                        inline-flex
                        items-center
                        justify-center
                        px-4
                        py-2.5
                        rounded-lg
                        bg-white
                        border
                        border-slate-200
                        text-blue-600
                        font-semibold
                        hover:bg-blue-50
                        transition
                      "
                    >
                      ← Back to Blog
                    </Link>

                    <Link
                      href="/explore"
                      className="
                        inline-flex
                        items-center
                        justify-center
                        px-4
                        py-2.5
                        rounded-lg
                        bg-blue-600
                        text-white
                        font-semibold
                        hover:bg-blue-700
                        transition
                      "
                    >
                      Explore Courses →
                    </Link>

                    <Link
                      href="/topunivers"
                      className="
                        inline-flex
                        items-center
                        justify-center
                        px-4
                        py-2.5
                        rounded-lg
                        bg-white
                        border
                        border-slate-200
                        text-blue-600
                        font-semibold
                        hover:bg-blue-50
                        transition
                      "
                    >
                      Browse Universities →
                    </Link>
                  </div>
                </div>
              </article>
            </main>

            {/* =================================================
                RIGHT SIDEBAR
                STICKY AFTER SCROLL
            ================================================== */}
            <aside
              className="
                lg:col-span-4
                min-w-0
                self-start
              "
            >
              <div
                className="
                  lg:sticky
                  lg:top-24
                  w-full
                "
              >
                <div
                  className="
                    bg-white
                    rounded-2xl
                    border
                    border-slate-200
                    shadow-sm
                    overflow-hidden
                  "
                >
                  <Blogget />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {catalogLinks}
      <Footer />
    </>
  );
}

