import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSidebar } from "../context/SidebarContext";

interface MenuItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  children?: { href: string; label: string }[];
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const [openSubmenus, setOpenSubmenus] = useState<{ [key: string]: boolean }>(
    {}
  );
  const router = useRouter();

  const toggleSubmenu = (label: string) => {
    setOpenSubmenus((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const menuItems: MenuItem[] = [
    {
      href: "/dashboard",
      label: "داشبورد",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <rect x="2" y="2" width="9" height="11" rx="2"></rect>
          <rect x="13" y="2" width="9" height="7" rx="2"></rect>
          <rect x="2" y="15" width="9" height="7" rx="2"></rect>
          <rect x="13" y="11" width="9" height="11" rx="2"></rect>
        </svg>
      ),
    },
    {
      href: "/users",
      label: "کاربران",
      icon: (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            {" "}
            <circle
              cx="12"
              cy="6"
              r="4"
              stroke="#c9c9c9"
              stroke-width="1.5"
            ></circle>{" "}
            <path
              d="M19.9975 18C20 17.8358 20 17.669 20 17.5C20 15.0147 16.4183 13 12 13C7.58172 13 4 15.0147 4 17.5C4 19.9853 4 22 12 22C14.231 22 15.8398 21.8433 17 21.5634"
              stroke="#c9c9c9"
              stroke-width="1.5"
              stroke-linecap="round"
            ></path>{" "}
          </g>
        </svg>
      ),
      children: [
        { href: "/users", label: "لیست کاربران" },
        { href: "/website-users", label: "کاربران سایت" },
        { href: "/roles", label: "لیست نقش‌ها" },
      ],
    },
    {
      href: "/categories",
      label: "کتگوری",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M2 6.478c0-1.377 0-2.065.222-2.609.325-.748.919-1.341 1.667-1.646C4.412 2 5.1 2 6.478 2c1.377 0 2.065 0 2.609.222.748.325 1.341.919 1.646 1.667.222.544.222 1.232.222 2.609 0 1.377 0 2.065-.222 2.609-.305.748-.898 1.341-1.646 1.646-.544.222-1.232.222-2.609.222-1.377 0-2.065 0-2.609-.222-.748-.305-1.341-.898-1.646-1.646C2 8.543 2 7.855 2 6.478zM2 17.522c0-1.377 0-2.065.222-2.609.325-.748.919-1.341 1.667-1.646.544-.222 1.232-.222 2.609-.222 1.377 0 2.065 0 2.609.222.748.325 1.341.919 1.646 1.667.222.544.222 1.232.222 2.609 0 1.377 0 2.065-.222 2.609-.305.748-.898 1.341-1.646 1.646-.544.222-1.232.222-2.609.222-1.377 0-2.065 0-2.609-.222-.748-.305-1.341-.898-1.646-1.646C2 19.587 2 18.899 2 17.522zM13.045 17.522c0-1.377 0-2.065.222-2.609.325-.748.919-1.341 1.667-1.646.544-.222 1.232-.222 2.609-.222 1.377 0 2.065 0 2.609.222.748.325 1.341.919 1.646 1.667.222.544.222 1.232.222 2.609 0 1.377 0 2.065-.222 2.609-.305.748-.898 1.341-1.646 1.646-.544.222-1.232.222-2.609.222-1.377 0-2.065 0-2.609-.222-.748-.305-1.341-.898-1.646-1.646-.222-.544-.222-1.232-.222-2.609z" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16.773 9.478c0 .414.336.75.75.75s.75-.336.75-.75V7.228h2.25c.414 0 .75-.336.75-.75s-.336-.75-.75-.75h-2.25v-2.25c0-.414-.336-.75-.75-.75s-.75.336-.75.75v2.25h-2.25c-.414 0-.75.336-.75.75s.336.75.75.75h2.25v2.25z"
          />
        </svg>
      ),
    },
    {
      href: "/posts",
      label: "پست",
      icon: (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M19.186 2.09c.521.25 1.136.612 1.625 1.101.49.49.852 1.104 1.1 1.625.313.654.11 1.408-.401 1.92l-7.214 7.213c-.31.31-.688.541-1.105.675l-4.222 1.353a.75.75 0 0 1-.943-.944l1.353-4.221a2.75 2.75 0 0 1 .674-1.105l7.214-7.214c.512-.512 1.266-.714 1.92-.402zm.211 2.516a3.608 3.608 0 0 0-.828-.586l-6.994 6.994a1.002 1.002 0 0 0-.178.241L9.9 14.102l2.846-1.496c.09-.047.171-.107.242-.178l6.994-6.994a3.61 3.61 0 0 0-.586-.828zM4.999 5.5A.5.5 0 0 1 5.47 5l5.53.005a1 1 0 0 0 0-2L5.5 3A2.5 2.5 0 0 0 3 5.5v12.577c0 .76.082 1.185.319 1.627.224.419.558.754.977.978.442.236.866.318 1.627.318h12.154c.76 0 1.185-.082 1.627-.318.42-.224.754-.559.978-.978.236-.442.318-.866.318-1.627V13a1 1 0 1 0-2 0v5.077c0 .459-.021.571-.082.684a.364.364 0 0 1-.157.157c-.113.06-.225.082-.684.082H5.923c-.459 0-.57-.022-.684-.082a.363.363 0 0 1-.157-.157c-.06-.113-.082-.225-.082-.684V5.5z"
              fill="#c9c9c9"
            ></path>
          </g>
        </svg>
      ),
    },
    {
      href: "/menu",
      label: "منو",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="w-5 h-5"
        >
          <path
            d="M4 6h16M4 12h10M4 18h5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      href: "/slider",
      label: "اسلایدر",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path
            opacity="0.4"
            d="M15 2H9C7.34 2 6 3.34 6 5V19C6 20.66 7.34 22 9 22H15C16.66 22 18 20.66 18 19V5C18 3.34 16.66 2 15 2Z"
          />
          <path d="M18.67 5.33h-.34c-.12 0-.22 0-.32.01.01.05.02.1.02.16V7v10v1.5c0 .06-.01.11-.02.16.1.01.2.01.32.01h.34c2.66 0 3.33-.67 3.33-3.33V8.67c0-2.66-.67-3.33-3.33-3.33z" />
          <path d="M6 18.5V17V7V5.5c0-.06.01-.11.02-.16-.1-.01-.2-.01-.32-.01H5.33c-2.66 0-3.33.67-3.33 3.33v6.66c0 2.66.67 3.33 3.33 3.33H5.67c.12 0 .22 0 .32-.01-.01-.05-.02-.1-.02-.16z" />
        </svg>
      ),
    },
    {
      href: "/products",
      label: "محصولات",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <path d="M22 7L12 2 2 7v10l10 5 10-5z" strokeLinejoin="round" />
          <path
            d="M2 7l10 5M12 22V12M22 7l-10 5M17 4.5l-10 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
      children: [
        { href: "/products", label: "لیست محصولات" },
        { href: "/products/add", label: "محصول جدید" },
        { href: "/product-category", label: "دسته‌بندی‌ها" },
      ],
    },
    {
      href: "/orders",
      label: "سفارشات",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <path
            d="M3 12H7.264c.758 0 1.45.428 1.789 1.106l.395.788c.338.678 1.03 1.106 1.788 1.106h1.694c.668 0 1.293-.334 1.664-.891l.875-1.218c.372-.557.996-.891 1.664-.891H21M3 12v6c0 1.105.895 2 2 2h14c1.105 0 2-.895 2-2v-6M3 12l2.513-5.702C5.806 5.517 6.552 5 7.386 5h9.228c.834 0 1.58.517 1.873 1.298L21 12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      href: "/gallery",
      label: "گالری",
      icon: (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            {" "}
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M11.9426 1.25H12.0574C14.3658 1.24999 16.1748 1.24998 17.5863 1.43975C19.031 1.63399 20.1711 2.03933 21.0659 2.93414C21.9607 3.82895 22.366 4.96897 22.5603 6.41371C22.75 7.82519 22.75 9.63423 22.75 11.9426V12.0309C22.75 13.9397 22.75 15.5023 22.6463 16.7745C22.5422 18.0531 22.3287 19.1214 21.8509 20.0087C21.6401 20.4001 21.3812 20.7506 21.0659 21.0659C20.1711 21.9607 19.031 22.366 17.5863 22.5603C16.1748 22.75 14.3658 22.75 12.0574 22.75H11.9426C9.63423 22.75 7.82519 22.75 6.41371 22.5603C4.96897 22.366 3.82895 21.9607 2.93414 21.0659C2.14086 20.2726 1.7312 19.2852 1.51335 18.0604C1.29935 16.8573 1.2602 15.3603 1.25207 13.5015C1.25 13.0287 1.25 12.5286 1.25 12.001L1.25 11.9426C1.24999 9.63423 1.24998 7.82519 1.43975 6.41371C1.63399 4.96897 2.03933 3.82895 2.93414 2.93414C3.82895 2.03933 4.96897 1.63399 6.41371 1.43975C7.82519 1.24998 9.63423 1.24999 11.9426 1.25ZM6.61358 2.92637C5.33517 3.09825 4.56445 3.42514 3.9948 3.9948C3.42514 4.56445 3.09825 5.33517 2.92637 6.61358C2.75159 7.91356 2.75 9.62178 2.75 12C2.75 12.5287 2.75 13.0257 2.75205 13.4949C2.76025 15.369 2.80214 16.7406 2.99017 17.7978C3.17436 18.8333 3.48774 19.4981 3.9948 20.0052C4.56445 20.5749 5.33517 20.9018 6.61358 21.0736C7.91356 21.2484 9.62178 21.25 12 21.25C14.3782 21.25 16.0864 21.2484 17.3864 21.0736C18.6648 20.9018 19.4355 20.5749 20.0052 20.0052C20.2151 19.7953 20.3872 19.5631 20.5302 19.2976C20.8619 18.6816 21.0531 17.8578 21.1513 16.6527C21.2494 15.4482 21.25 13.9459 21.25 12C21.25 9.62178 21.2484 7.91356 21.0736 6.61358C20.9018 5.33517 20.5749 4.56445 20.0052 3.9948C19.4355 3.42514 18.6648 3.09825 17.3864 2.92637C16.0864 2.75159 14.3782 2.75 12 2.75C9.62178 2.75 7.91356 2.75159 6.61358 2.92637Z"
              fill="#ffffff"
            ></path>{" "}
            <path
              opacity="0.4"
              d="M20.6069 19.1463L17.7765 16.599C16.737 15.6634 15.1889 15.5702 14.0446 16.3744L13.7464 16.5839C12.9513 17.1428 11.8695 17.0491 11.1822 16.3618L6.89252 12.0721C6.03631 11.2159 4.66289 11.1702 3.75162 11.9675L2.75049 12.8435C2.75077 13.0665 2.75128 13.2835 2.7522 13.4949C2.7604 15.369 2.80229 16.7406 2.99032 17.7978C3.17451 18.8333 3.48788 19.4981 3.99494 20.0052C4.5646 20.5749 5.33532 20.9018 6.61372 21.0736C7.9137 21.2484 9.62192 21.25 12.0001 21.25C14.3784 21.25 16.0866 21.2484 17.3866 21.0736C18.665 20.9018 19.4357 20.5749 20.0054 20.0052C20.2153 19.7953 20.3873 19.5631 20.5303 19.2976C20.5568 19.2485 20.5823 19.1981 20.6069 19.1463Z"
              fill="#ffffff"
            ></path>{" "}
          </g>
        </svg>
      ),
    },

    {
      href: "/comments",
      label: "کامنت",
      icon: (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            {" "}
            <g
              id="页面-1"
              stroke="none"
              stroke-width="1"
              fill="none"
              fill-rule="evenodd"
            >
              {" "}
              <g
                id="Contact"
                transform="translate(-96.000000, -48.000000)"
                fill-rule="nonzero"
              >
                {" "}
                <g
                  id="comment_fill"
                  transform="translate(96.000000, 48.000000)"
                >
                  {" "}
                  <path
                    d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                    id="MingCute"
                    fill-rule="nonzero"
                  >
                    {" "}
                  </path>{" "}
                  <path
                    d="M19,10 C20.6569,10 22,11.3431 22,13 L22,16 C22,17.6569 20.6569,19 19,19 L19,19.9662 C19,21.026 17.7639,21.605 16.9498,20.9265 L14.6379,19 L12,19 C10.3431,19 9,17.6569 9,16 L9,13 C9,11.3431 10.3431,10 12,10 L19,10 Z M16,4 C17.6569,4 19,5.34315 19,7 L19,8 L11,8 C8.79086,8 7,9.79086 7,12 L7,16 C7,17.0445 7.40037,17.9956 8.05602,18.708 L7,19.5 C6.17596,20.118 5,19.5301 5,18.5 L5,17 C3.34315,17 2,15.6569 2,14 L2,7 C2,5.34315 3.34315,4 5,4 L16,4 Z"
                    id="形状"
                    fill="#c9c9c9"
                  >
                    {" "}
                  </path>{" "}
                </g>{" "}
              </g>{" "}
            </g>{" "}
          </g>
        </svg>
      ),
    },

    {
      href: "/coupons",
      label: "کوپن‌ها",
      icon: (
        <svg viewBox="0 0 512 512" fill="currentColor" className="w-5 h-5">
          <path d="M196.88 125.972c-6.527-6.527-17.113-6.529-23.641 0l-47.284 47.283c-6.529 6.527-6.529 17.113 0 23.641 6.527 6.529 17.113 6.529 23.641 0l47.284-47.283c6.529-6.527 6.529-17.113 0-23.641z" />
          <path d="M492.398 326.925c12.63-12.63 19.586-29.422 19.586-47.284 0-17.861-6.955-34.653-19.586-47.283L279.625 19.585C266.995 6.955 250.203 0 232.342 0s-34.653 6.955-47.283 19.585l-12.806 12.806C133.112 4.535 78.292 8.147 43.211 43.227 7.459 78.978 4.917 133.846 32.365 172.28l-12.795 12.795c-26.072 26.072-26.072 68.493 0 94.565l212.774 212.774c12.63 12.63 29.422 19.585 47.284 19.585s34.653-6.955 47.283-19.585l12.795-12.795c38.444 27.454 93.315 24.892 129.053-10.846 35.738-35.738 38.302-90.609 10.846-129.053L492.398 326.925z" />
        </svg>
      ),
    },

    {
      href: "/seo",
      label: "سئو",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M7 14l3-3 4 4 5-5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="14" r="0.75" fill="currentColor" />
          <circle cx="10" cy="11" r="0.75" fill="currentColor" />
          <circle cx="14" cy="15" r="0.75" fill="currentColor" />
          <circle cx="19" cy="10" r="0.75" fill="currentColor" />
        </svg>
      ),
      children: [
        { href: "/seo", label: "سئو صفحه" },
        { href: "/seo-profile", label: "سئو پروفایل" },
        { href: "/social-links", label: "صفحات اجتماعی" },
        { href: "/sitemap", label: "تنظیمات سایت‌مپ" },
        { href: "/robots.txt", label: "تنظیمات ربات" },
      ],
    },

    {
      href: "/form",
      label: "فرم ساز",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" ry="2" />
          <line x1="7" y1="8" x2="17" y2="8" strokeLinecap="round" />
          <line x1="7" y1="12" x2="17" y2="12" strokeLinecap="round" />
          <line x1="7" y1="16" x2="12" y2="16" strokeLinecap="round" />
        </svg>
      ),
      children: [
        { href: "/form", label: "ساخت فرم" },
        { href: "/getforms", label: "لیست فرم‌ها" },
      ],
    },
    {
      href: "/tickets",
      label: "تیکت‌ها",
      icon: (
        <svg viewBox="0 0 18 18" fill="currentColor" className="w-5 h-5">
          <path
            d="M16 7.184C16 3.14 12.86 0 9 0S2 3.14 2 7c-1.163.597-2 1.696-2 3v2a3 3 0 0 0 3 3h1a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1 5 5 0 0 1 10 0 1 1 0 0 0-1 1v6a1 1 0 0 0 1 1v1h-2.592c-.206-.581-.756-1-1.408-1H8a1.5 1.5 0 0 0 0 3h6a2 2 0 0 0 2-2v-1.183A2.992 2.992 0 0 0 18 12v-2a2.99 2.99 0 0 0-2-2.816L-7 62"
            fillRule="evenodd"
          />
        </svg>
      ),
    },
    {
      href: "/sms-events",
      label: "مدیریت پیام‌ها",
      icon: (
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            {" "}
            <path
              d="M4.99951 16.55V19.9C4.99922 20.3102 5.11905 20.7114 5.34418 21.0542C5.56931 21.397 5.88994 21.6665 6.26642 21.8292C6.6429 21.9919 7.05875 22.0408 7.46271 21.9698C7.86666 21.8989 8.24103 21.7113 8.53955 21.4301L11.1495 18.9701H12.0195C17.5395 18.9701 22.0195 15.1701 22.0195 10.4701C22.0195 5.77009 17.5395 1.97009 12.0195 1.97009C6.49953 1.97009 2.01953 5.78009 2.01953 10.4701C2.042 11.6389 2.32261 12.7882 2.84125 13.8358C3.35989 14.8835 4.10373 15.8035 5.01953 16.53L4.99951 16.55Z"
              stroke="#c9c9c9"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            ></path>{" "}
          </g>
        </svg>
      ),
    },
    {
      href: "/reaction",
      label: "واکنش‌ها",
      icon: (
        <svg viewBox="0 0 1000 1000" fill="currentColor" className="w-5 h-5">
          <path d="M623 66v29q0 9-6.5 16t-16.5 7H47q-10 0-17-7t-7-16V66q0-9 7-16t17-7h553q10 0 16.5 7t6.5 16zm-23 116H47q-10 0-17 7t-7 17v28q0 10 7 16.5t17 6.5h553q10 0 16.5-6.5T623 234v-28q0-10-6.5-17t-16.5-7zM293 322H47q-10 0-17 6.5T23 345v28q0 10 7 17t17 7h246q10 0 16.5-7t6.5-17v-28q0-10-6.5-16.5T293 322zm-93 139H47q-10 0-17 7t-7 16v28q0 10 7 17t17 7h153q10 0 16.5-7t6.5-17v-28q0-9-6.5-16t-16.5-7zm770 186q0 97-54 178T772.5 943t-185 18-164-87.5T336 710t18-185 118-144 178-54q87 0 161 44 73 43 115 115 44 75 44 161z" />
        </svg>
      ),
    },
    {
      href: "/analyze",
      label: "آنالیز",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <path d="M3 3V21H21" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M7 15L10 10L13 13L17 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="15" r="1" fill="currentColor" />
          <circle cx="10" cy="10" r="1" fill="currentColor" />
          <circle cx="13" cy="13" r="1" fill="currentColor" />
          <circle cx="17" cy="7" r="1" fill="currentColor" />
        </svg>
      ),
    },

    {
      href: "/AiContentGenerator",
      label: "نویسنده هوش مصنوعی",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-5 h-5"
        >
          <path d="M12 2c1.1 0 2 .9 2 2v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V4c0-1.1.9-2 2-2" />
          <path d="M12 2c-1.1 0-2 .9-2 2v1.5c0 .83-.67 1.5-1.5 1.5S7 6.33 7 5.5V4c0-1.1-.9-2-2-2" />
          <path d="M12 22v-6" />
          <path d="M8 22l4-4 4 4" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
  ];

  const isSidebarVisible = isExpanded || isMobileOpen || isHovered;
  const sidebarWidth = isSidebarVisible ? "w-64" : "w-20";

  return (
    <aside
      className={`
        fixed top-0 right-0 h-screen
        bg-gray-600
        border-l border-gray-700
        transition-all duration-300 ease-in-out
        z-50 overflow-hidden
        ${sidebarWidth}
        ${isMobileOpen ? "translate-x-0" : "translate-x-full"}
        lg:translate-x-0
        flex flex-col
        shadow-2xl
      `}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div
          className={`
            bg-gray-100
      flex items-center justify-center
      rounded-xl p-3 text-white font-bold
      transition-all duration-300
      ${isSidebarVisible ? "w-full h-15" : "w-full h-full"}
    `}
        >
          <img
            src={isSidebarVisible ? "/logo.png" : "/logo.png"}
            alt="Webofen Logo"
            className={`object-contain transition-all duration-300 ${
              isSidebarVisible ? "w-full h-full" : "w-8 h-8"
            }`}
          />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = router.pathname === item.href;
          const hasChildren = Array.isArray(item.children);
          const isOpen = openSubmenus[item.label];
          const isChildActive =
            hasChildren &&
            item.children?.some((child) => router.pathname === child.href);

          return (
            <div key={item.href || item.label} className="space-y-1">
              {/* Main Menu Item */}
              {hasChildren ? (
                <button
                  onClick={() => toggleSubmenu(item.label)}
                  className={`
                    w-full flex items-center p-3 rounded-xl
                    transition-all duration-200
                    group relative overflow-hidden
                    ${
                      isActive || isChildActive || isOpen
                        ? "bg-blue-600/20 text-blue-400 border-r-2 border-blue-400"
                        : "text-gray-300 hover:bg-gray-700/50 hover:text-white"
                    }
                  `}
                >
                  {/* Icon */}
                  <div
                    className={`
                    flex-shrink-0 transition-transform duration-200
                    ${isSidebarVisible ? "ml-2" : "mx-auto"}
                  `}
                  >
                    {item.icon}
                  </div>

                  {/* Label */}
                  {isSidebarVisible && (
                    <>
                      <span className="flex-1 text-right text-sm font-medium mr-2">
                        {item.label}
                      </span>
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </>
                  )}
                </button>
              ) : (
                <Link href={item.href}>
                  <div
                    className={`
                      flex items-center p-3 rounded-xl
                      transition-all duration-200
                      group cursor-pointer relative overflow-hidden
                      ${
                        isActive
                          ? "bg-blue-600/20 text-blue-100 border-r-2 border-blue-400"
                          : "text-gray-300 hover:bg-gray-700/50 hover:text-white"
                      }
                    `}
                  >
                    {/* Icon */}
                    <div
                      className={`
                      flex-shrink-0 transition-transform duration-200
                      ${isSidebarVisible ? "ml-2" : "mx-auto"}
                    `}
                    >
                      {item.icon}
                    </div>

                    {/* Label */}
                    {isSidebarVisible && (
                      <span className="flex-1 text-right text-sm font-medium mr-2">
                        {item.label}
                      </span>
                    )}

                    {/* Active indicator */}
                    {isActive && (
                      <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-6 bg-blue-400 rounded-full" />
                    )}
                  </div>
                </Link>
              )}

              {/* Submenu Items */}
              {hasChildren && isOpen && isSidebarVisible && (
                <div className="mr-4 space-y-1 animate-in fade-in duration-200">
                  {item.children?.map((child) => {
                    const isChildActive = router.pathname === child.href;
                    return (
                      <Link key={child.href} href={child.href}>
                        <div
                          className={`
                            flex items-center gap-1 p-2 pr-4 rounded-lg
                            transition-all duration-200 text-sm
                            cursor-pointer
                            ${
                              isChildActive
                                ? "bg-blue-500/10 text-blue-400"
                                : "text-gray-400 hover:bg-gray-700/30 hover:text-gray-200"
                            }
                          `}
                        >
                          <div className="w-1 h-1 rounded-full bg-current mr-2 opacity-60" />
                          <span className="text-right">{child.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

export default AppSidebar;
