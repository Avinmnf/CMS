import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSidebar } from "../context/SidebarContext";

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const [openSubmenus, setOpenSubmenus] = useState<{ [key: string]: boolean }>(
    {}
  );
  const router = useRouter();

  // Store current active path (you can also use router.pathname directly)
  const [activePath, setActivePath] = useState(router.pathname);
  const toggleSubmenu = (label: string) => {
    setOpenSubmenus((prev) => ({ ...prev, [label]: !prev[label] }));
  };
  const links = [
    {
      href: "/dashboard",
      label: "داشبورد",
      icon: (
        <svg
          fill="#ffffff"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          id="dashboard"
          className="icon glyph w-5 ml-2"
          stroke="#ffffff"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <rect x="2" y="2" width="9" height="11" rx="2"></rect>
            <rect x="13" y="2" width="9" height="7" rx="2"></rect>
            <rect x="2" y="15" width="9" height="7" rx="2"></rect>
            <rect x="13" y="11" width="9" height="11" rx="2"></rect>
          </g>
        </svg>
      ),
    },
    {
      href: "/menu",
      label: "منو",
      icon: (
        <svg
          className="w-5 ml-2"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          stroke="#ffffff"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              d="M4 6H20M4 12H14M4 18H9"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            ></path>
          </g>
        </svg>
      ),
    },
    {
      href: "/categories",
      label: "کتگوری",
      icon: (
        <svg
          className="w-5 ml-2"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              d="M2 6.47762C2 5.1008 2 4.4124 2.22168 3.86821C2.52645 3.12007 3.12007 2.52645 3.86821 2.22168C4.4124 2 5.1008 2 6.47762 2V2C7.85443 2 8.54284 2 9.08702 2.22168C9.83517 2.52645 10.4288 3.12007 10.7336 3.86821C10.9552 4.4124 10.9552 5.1008 10.9552 6.47762V6.47762C10.9552 7.85443 10.9552 8.54284 10.7336 9.08702C10.4288 9.83517 9.83517 10.4288 9.08702 10.7336C8.54284 10.9552 7.85443 10.9552 6.47762 10.9552V10.9552C5.1008 10.9552 4.4124 10.9552 3.86821 10.7336C3.12007 10.4288 2.52645 9.83517 2.22168 9.08702C2 8.54284 2 7.85443 2 6.47762V6.47762Z"
              fill="#ffffff"
            />
            <path
              d="M2 17.5224C2 16.1456 2 15.4572 2.22168 14.913C2.52645 14.1649 3.12007 13.5712 3.86821 13.2665C4.4124 13.0448 5.1008 13.0448 6.47762 13.0448V13.0448C7.85443 13.0448 8.54284 13.0448 9.08702 13.2665C9.83517 13.5712 10.4288 14.1649 10.7336 14.913C10.9552 15.4572 10.9552 16.1456 10.9552 17.5224V17.5224C10.9552 18.8992 10.9552 19.5876 10.7336 20.1318C10.4288 20.88 9.83517 21.4736 9.08702 21.7783C8.54284 22 7.85443 22 6.47762 22V22C5.1008 22 4.4124 22 3.86821 21.7783C3.12007 21.4736 2.52645 20.88 2.22168 20.1318C2 19.5876 2 18.8992 2 17.5224V17.5224Z"
              fill="#ffffff"
            />
            <path
              d="M13.0449 17.5224C13.0449 16.1456 13.0449 15.4572 13.2666 14.913C13.5714 14.1649 14.165 13.5712 14.9131 13.2665C15.4573 13.0448 16.1457 13.0448 17.5225 13.0448V13.0448C18.8994 13.0448 19.5878 13.0448 20.1319 13.2665C20.8801 13.5712 21.4737 14.1649 21.7785 14.913C22.0002 15.4572 22.0002 16.1456 22.0002 17.5224V17.5224C22.0002 18.8992 22.0002 19.5876 21.7785 20.1318C21.4737 20.88 20.8801 21.4736 20.1319 21.7783C19.5878 22 18.8994 22 17.5225 22V22C16.1457 22 15.4573 22 14.9131 21.7783C14.165 21.4736 13.5714 20.88 13.2666 20.1318C13.0449 19.5876 13.0449 18.8992 13.0449 17.5224V17.5224Z"
              fill="#ffffff"
            />
            <path
              clipRule="evenodd"
              fillRule="evenodd"
              d="M16.7725 9.47766C16.7725 9.89187 17.1082 10.2277 17.5225 10.2277C17.9367 10.2277 18.2725 9.89187 18.2725 9.47766V7.22766H20.5225C20.9367 7.22766 21.2725 6.89187 21.2725 6.47766C21.2725 6.06345 20.9367 5.72766 20.5225 5.72766H18.2725V3.47766C18.2725 3.06345 17.9367 2.72766 17.5225 2.72766C17.1082 2.72766 16.7725 3.06345 16.7725 3.47766L16.7725 5.72766H14.5225C14.1082 5.72766 13.7725 6.06345 13.7725 6.47766C13.7725 6.89187 14.1082 7.22766 14.5225 7.22766H16.7725L16.7725 9.47766Z"
              fill="#ffffff"
            />
          </g>
        </svg>
      ),
    },
    {
      href: "/posts",
      label: "پست",
      icon: (
        <svg
          className="w-5 ml-2"
          fill="#ffffff"
          viewBox="0 0 32 32"
          style={{
            fillRule: "evenodd",
            clipRule: "evenodd",
            strokeLinejoin: "round",
            strokeMiterlimit: 2,
          }}
          version="1.1"
          xmlSpace="preserve"
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          stroke="#ffffff"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <g id="Layer1">
              <path d="M16,6l-13,0c-0.552,0 -1,0.448 -1,1l0,22c0,0.552 0.448,1 1,1l22,0c0.552,0 1,-0.448 1,-1l0,-13c0,-0.552 -0.448,-1 -1,-1c-0.552,-0 -1,0.448 -1,1l0,12c0,0 -20,0 -20,0c0,0 0,-20 0,-20c-0,0 12,0 12,0c0.552,0 1,-0.448 1,-1c0,-0.552 -0.448,-1 -1,-1Zm-9,19l14,-0c0.552,0 1,-0.448 1,-1c0,-0.552 -0.448,-1 -1,-1l-14,0c-0.552,0 -1,0.448 -1,1c0,0.552 0.448,1 1,1Zm-0,-4l4,0c0.552,-0 1,-0.448 1,-1c-0,-0.552 -0.448,-1 -1,-1l-4,0c-0.552,-0 -1,0.448 -1,1c-0,0.552 0.448,1 1,1Zm22.707,-13.293c0.391,-0.39 0.391,-1.024 0,-1.414l-4,-4c-0.39,-0.391 -1.024,-0.391 -1.414,-0l-10,10c-0.14,0.139 -0.235,0.317 -0.274,0.511l-1,5c-0.065,0.328 0.037,0.667 0.274,0.903c0.236,0.237 0.575,0.339 0.903,0.274l5,-1c0.194,-0.039 0.372,-0.134 0.511,-0.274l10,-10Zm-22.707,9.293l4,0c0.552,0 1,-0.448 1,-1c0,-0.552 -0.448,-1 -1,-1l-4,0c-0.552,0 -1,0.448 -1,1c0,0.552 0.448,1 1,1Zm0,-4l5,-0c0.552,0 1,-0.448 1,-1c0,-0.552 -0.448,-1 -1,-1l-5,-0c-0.552,0 -1,0.448 -1,1c0,0.552 0.448,1 1,1Z"></path>
            </g>
          </g>
        </svg>
      ),
    },
    {
      href: "/slider",
      label: "اسلایدر",
      icon: (
        <svg
          className="w-5 ml-2"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              opacity="0.4"
              d="M15 2H9C7.34 2 6 3.34 6 5V19C6 20.66 7.34 22 9 22H15C16.66 22 18 20.66 18 19V5C18 3.34 16.66 2 15 2Z"
              fill="#ffffff"
            ></path>
            <path
              d="M18.6705 5.33008H18.3305C18.2105 5.33008 18.1005 5.33008 17.9805 5.34008C17.9905 5.39008 18.0005 5.44008 18.0005 5.50008V7.00008V17.0001V18.5001C18.0005 18.5601 17.9905 18.6101 17.9805 18.6601C18.0905 18.6701 18.2005 18.6701 18.3305 18.6701H18.6705C21.3305 18.6701 22.0005 18.0001 22.0005 15.3301V8.67008C22.0005 6.00008 21.3305 5.33008 18.6705 5.33008Z"
              fill="#ffffff"
            ></path>
            <path
              d="M6 18.5001V17.0001V7.00008V5.50008C6 5.44008 6.01 5.39008 6.02 5.34008C5.9 5.33008 5.79 5.33008 5.67 5.33008H5.33C2.67 5.33008 2 6.00008 2 8.67008V15.3301C2 18.0001 2.67 18.6701 5.33 18.6701H5.67C5.79 18.6701 5.9 18.6701 6.02 18.6601C6.01 18.6101 6 18.5601 6 18.5001Z"
              fill="#ffffff"
            ></path>
          </g>
        </svg>
      ),
    },
    {
      href: "/comments",
      label: "کامنت",
      icon: (
        <svg
          viewBox="0 3 21 20"
          className="w-6 ml-1"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              d="M9.0001 8.517C8.58589 8.517 8.2501 8.85279 8.2501 9.267C8.2501 9.68121 8.58589 10.017 9.0001 10.017V8.517ZM16.0001 10.017C16.4143 10.017 16.7501 9.68121 16.7501 9.267C16.7501 8.85279 16.4143 8.517 16.0001 8.517V10.017ZM9.8751 11.076C9.46089 11.076 9.1251 11.4118 9.1251 11.826C9.1251 12.2402 9.46089 12.576 9.8751 12.576V11.076ZM15.1251 12.576C15.5393 12.576 15.8751 12.2402 15.8751 11.826C15.8751 11.4118 15.5393 11.076 15.1251 11.076V12.576ZM9.1631 5V4.24998L9.15763 4.25002L9.1631 5ZM15.8381 5L15.8438 4.25H15.8381V5ZM19.5001 8.717L18.7501 8.71149V8.717H19.5001ZM19.5001 13.23H18.7501L18.7501 13.2355L19.5001 13.23ZM18.4384 15.8472L17.9042 15.3207L17.9042 15.3207L18.4384 15.8472ZM15.8371 16.947V17.697L15.8426 17.697L15.8371 16.947ZM9.1631 16.947V16.197C9.03469 16.197 8.90843 16.23 8.79641 16.2928L9.1631 16.947ZM5.5001 19H4.7501C4.7501 19.2662 4.89125 19.5125 5.12097 19.6471C5.35068 19.7817 5.63454 19.7844 5.86679 19.6542L5.5001 19ZM5.5001 8.717H6.25012L6.25008 8.71149L5.5001 8.717ZM6.56175 6.09984L6.02756 5.5734H6.02756L6.56175 6.09984ZM9.0001 10.017H16.0001V8.517H9.0001V10.017ZM9.8751 12.576H15.1251V11.076H9.8751V12.576ZM9.1631 5.75H15.8381V4.25H9.1631V5.75ZM15.8324 5.74998C17.4559 5.76225 18.762 7.08806 18.7501 8.71149L20.2501 8.72251C20.2681 6.2708 18.2955 4.26856 15.8438 4.25002L15.8324 5.74998ZM18.7501 8.717V13.23H20.2501V8.717H18.7501ZM18.7501 13.2355C18.7558 14.0153 18.4516 14.7653 17.9042 15.3207L18.9726 16.3736C19.7992 15.5348 20.2587 14.4021 20.2501 13.2245L18.7501 13.2355ZM17.9042 15.3207C17.3569 15.8761 16.6114 16.1913 15.8316 16.197L15.8426 17.697C17.0201 17.6884 18.1461 17.2124 18.9726 16.3736L17.9042 15.3207ZM15.8371 16.197H9.1631V17.697H15.8371V16.197ZM8.79641 16.2928L5.13341 18.3458L5.86679 19.6542L9.52979 17.6012L8.79641 16.2928ZM6.2501 19V8.717H4.7501V19H6.2501ZM6.25008 8.71149C6.24435 7.93175 6.54862 7.18167 7.09595 6.62627L6.02756 5.5734C5.20098 6.41216 4.74147 7.54494 4.75012 8.72251L6.25008 8.71149ZM7.09595 6.62627C7.64328 6.07088 8.38882 5.75566 9.16857 5.74998L9.15763 4.25002C7.98006 4.2586 6.85413 4.73464 6.02756 5.5734L7.09595 6.62627Z"
              fill="#ffffff"
            />
          </g>
        </svg>
      ),
    },
    {
      href: "/products",
      label: "محصولات",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 ml-2"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g fill="none" fill-rule="evenodd">
            <path
              fill="#FFF"
              fill-opacity=".01"
              fill-rule="nonzero"
              d="M24 0H0v24h24z"
            />
            <path
              stroke="#fff"
              stroke-linejoin="round"
              stroke-width="1.5"
              d="M22 7 12 2 2 7v10l10 5 10-5z"
            />
            <path
              stroke="#fff"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
              d="m2 7 10 5M12 22V12M22 7l-10 5M17 4.5l-10 5"
            />
          </g>
        </svg>
      ),
      children: [
        { href: "/products", label: "لیست محصولات" },
        { href: "/products/add", label: "محصول جدید" },
        { href: "/product-category", label: "دسته ‌بندی‌ ها" },
      ],
    },
    {
      href: "/orders",
      label: "سفارشات",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 ml-2"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 12H7.26393C8.02148 12 8.714 12.428 9.05279 13.1056L9.44721 13.8944C9.786 14.572 10.4785 15 11.2361 15H12.9296C13.5983 15 14.2228 14.6658 14.5937 14.1094L15.4063 12.8906C15.7772 12.3342 16.4017 12 17.0704 12H21M3 12V18C3 19.1046 3.89543 20 5 20H19C20.1046 20 21 19.1046 21 18V12M3 12L5.51334 5.29775C5.80607 4.51715 6.55231 4 7.386 4H16.614C17.4477 4 18.1939 4.51715 18.4867 5.29775L21 12"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
      children: [
        { href: "/orders", label: "همه سفارشات" },
        { href: "/orderitems", label: "جزئیات سفارشات" },
      ],
    },
    {
      href: "/coupons",
      label: "کوپن ها",
      icon: (
        <svg
          className="w-5 ml-2"
          fill="#ffffff"
          height="18px"
          width="18px"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 511.999 511.999"
          stroke="#ffffff"
        >
          <g>
            <g>
              <path d="M196.88,125.972c-6.527-6.527-17.113-6.529-23.641,0l-47.284,47.283c-6.529,6.527-6.529,17.113,0,23.641 c6.527,6.529,17.113,6.529,23.641,0l47.284-47.283C203.409,143.086,203.409,132.5,196.88,125.972z" />
            </g>
          </g>
          <g>
            <g>
              <path d="M492.398,326.925c12.63-12.63,19.586-29.422,19.586-47.284c0-17.861-6.955-34.653-19.586-47.283L279.625,19.585 C266.995,6.955,250.203,0,232.342,0s-34.653,6.955-47.283,19.585l-12.806,12.806C133.112,4.535,78.292,8.147,43.211,43.227 C7.459,78.978,4.917,133.846,32.365,172.28l-12.795,12.795c-26.072,26.072-26.072,68.493,0,94.565l212.774,212.774 c12.63,12.63,29.422,19.585,47.284,19.585s34.653-6.955,47.283-19.585l12.795-12.795c38.444,27.454,93.315,24.892,129.053-10.846 c35.738-35.738,38.302-90.609,10.846-129.053L492.398,326.925z M468.757,303.283l-23.641,23.641 c-6.524,6.523-6.529,17.113,0,23.641c26.132,26.132,26.137,68.43,0,94.566c-26.132,26.131-68.43,26.137-94.566,0 c-6.526-6.529-17.112-6.527-23.641,0l-23.642,23.641c-13.066,13.066-34.214,13.067-47.284,0L66.851,279.642l35.461-35.461 c6.529-6.529,6.529-17.113,0-23.641c-6.527-6.529-17.113-6.529-23.641,0l-35.461,35.461c-13.065-13.066-13.068-34.214,0-47.283 l23.642-23.641c6.524-6.523,6.529-17.114,0-23.641c-12.63-12.63-19.586-29.422-19.586-47.284 c0-36.955,29.908-66.868,66.868-66.868c17.861,0,34.653,6.957,47.284,19.586c6.527,6.529,17.113,6.527,23.641,0l23.642-23.641 c6.315-6.315,14.711-9.793,23.641-9.793c8.931,0,17.327,3.478,23.642,9.793l-35.462,35.462c-6.529,6.527-6.529,17.113,0,23.641 c6.527,6.529,17.112,6.529,23.641,0l35.461-35.464l189.131,189.132C481.825,269.069,481.824,290.215,468.757,303.283z" />
            </g>
          </g>
          <g>
            <g>
              <path d="M279.625,145.905c-9.232,0-16.717,7.485-16.717,16.717v234.039c0,9.232,7.485,16.717,16.717,16.717 c9.232,0,16.717-7.485,16.717-16.717V162.622C296.342,153.39,288.858,145.905,279.625,145.905z" />
            </g>
          </g>
          <g>
            <g>
              <path d="M179.323,229.491c-27.653,0-50.151,22.498-50.151,50.151c0,27.653,22.498,50.151,50.151,50.151 c27.653,0,50.151-22.498,50.151-50.151C229.474,251.988,206.976,229.491,179.323,229.491z M179.323,296.359 c-9.218,0-16.717-7.499-16.717-16.717s7.499-16.717,16.717-16.717s16.717,7.499,16.717,16.717S188.541,296.359,179.323,296.359z" />
            </g>
          </g>
          <g>
            <g>
              <path d="M379.928,229.491c-27.653,0-50.151,22.498-50.151,50.151c0,27.653,22.498,50.151,50.151,50.151 c27.653,0,50.151-22.498,50.151-50.151C430.079,251.988,407.581,229.491,379.928,229.491z M379.928,296.359 c-9.218,0-16.717-7.499-16.717-16.717s7.499-16.717,16.717-16.717c9.218,0,16.717,7.499,16.717,16.717 S389.146,296.359,379.928,296.359z" />
            </g>
          </g>
        </svg>
      ),
    },
    {
      href: "/gallery",
      label: "گالری",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 ml-2"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M21.9998 12.6978C21.9983 14.1674 21.9871 15.4165 21.9036 16.4414C21.8067 17.6308 21.6081 18.6246 21.1636 19.45C20.9676 19.814 20.7267 20.1401 20.4334 20.4334C19.601 21.2657 18.5405 21.6428 17.1966 21.8235C15.8835 22 14.2007 22 12.0534 22H11.9466C9.79929 22 8.11646 22 6.80345 21.8235C5.45951 21.6428 4.39902 21.2657 3.56664 20.4334C2.82871 19.6954 2.44763 18.777 2.24498 17.6376C2.04591 16.5184 2.00949 15.1259 2.00192 13.3967C2 12.9569 2 12.4917 2 12.0009V11.9466C1.99999 9.79929 1.99998 8.11646 2.17651 6.80345C2.3572 5.45951 2.73426 4.39902 3.56664 3.56664C4.39902 2.73426 5.45951 2.3572 6.80345 2.17651C7.97111 2.01952 9.47346 2.00215 11.302 2.00024C11.6873 1.99983 12 2.31236 12 2.69767C12 3.08299 11.6872 3.3952 11.3019 3.39561C9.44749 3.39757 8.06751 3.41446 6.98937 3.55941C5.80016 3.7193 5.08321 4.02339 4.5533 4.5533C4.02339 5.08321 3.7193 5.80016 3.55941 6.98937C3.39683 8.19866 3.39535 9.7877 3.39535 12C3.39535 12.2702 3.39535 12.5314 3.39567 12.7844L4.32696 11.9696C5.17465 11.2278 6.45225 11.2704 7.24872 12.0668L11.2392 16.0573C11.8785 16.6966 12.8848 16.7837 13.6245 16.2639L13.9019 16.0689C14.9663 15.3209 16.4064 15.4076 17.3734 16.2779L20.0064 18.6476C20.2714 18.091 20.4288 17.3597 20.5128 16.3281C20.592 15.3561 20.6029 14.1755 20.6044 12.6979C20.6048 12.3126 20.917 12 21.3023 12C21.6876 12 22.0002 12.3125 21.9998 12.6978Z"
            fill="#ffffff"
          />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M17.5 11C15.3787 11 14.318 11 13.659 10.341C13 9.68198 13 8.62132 13 6.5C13 4.37868 13 3.31802 13.659 2.65901C14.318 2 15.3787 2 17.5 2C19.6213 2 20.682 2 21.341 2.65901C22 3.31802 22 4.37868 22 6.5C22 8.62132 22 9.68198 21.341 10.341C20.682 11 19.6213 11 17.5 11ZM18.25 4.5C18.25 4.08579 17.9142 3.75 17.5 3.75C17.0858 3.75 16.75 4.08579 16.75 4.5V5.75H15.5C15.0858 5.75 14.75 6.08579 14.75 6.5C14.75 6.91421 15.0858 7.25 15.5 7.25H16.75V8.5C16.75 8.91421 17.0858 9.25 17.5 9.25C17.9142 9.25 18.25 8.91421 18.25 8.5V7.25H19.5C19.9142 7.25 20.25 6.91421 20.25 6.5C20.25 6.08579 19.9142 5.75 19.5 5.75H18.25V4.5Z"
            fill="#ffffff"
          />
        </svg>
      ),
    },
    {
      href: "/seo",
      label: "سئو",
      icon: (
        <svg
          className="w-5 ml-2"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M3 3v18h18" />
          <path d="M7 14l3-3 4 4 5-5" />
          <circle cx="7" cy="14" r="0.75" fill="#ffffff" />
          <circle cx="10" cy="11" r="0.75" fill="#ffffff" />
          <circle cx="14" cy="15" r="0.75" fill="#ffffff" />
          <circle cx="19" cy="10" r="0.75" fill="#ffffff" />
        </svg>
      ),
      children: [
        { href: "/seo", label: "سئو صفحه" },
        { href: "/seo-profile", label: "سئو پروفایل" },
        { href: "/social-links", label: "صفحات اجتماعی " },
        { href: "/sitemap", label: " تنظیمات سایت مپ " },
        { href: "/robots.txt", label: " تنظیمات ربات   " },
      ],
    },

    {
      href: "/users", // لینک به صفحه کاربران
      label: "کاربران",
      icon: (
        <svg
          className="w-5 ml-2"
          fill="none"
          stroke="#ffffff"
          strokeWidth={2}
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5.121 17.804A6 6 0 0112 15a6 6 0 016.879 2.804M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      children: [
        { href: "/users", label: "لیست کاربران " },
        { href: "/website-users", label: "کاربران سایت" },
        { href: "/roles", label: "لیست نقش ها" },
      ],
    },
    {
      href: "/AiContentGenerator",
      label: "نویسنده هوش مصنوعی",
      icon: (
        <svg
          className="w-5 ml-2"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M12 2C13.1 2 14 2.9 14 4v1.5c0 .83.67 1.5 1.5 1.5S17 6.33 17 5.5V4c0-1.1.9-2 2-2" />
          <path d="M12 2C10.9 2 10 2.9 10 4v1.5C10 6.33 9.33 7 8.5 7S7 6.33 7 5.5V4c0-1.1-.9-2-2-2" />
          <path d="M12 22v-6" />
          <path d="M8 22l4-4 4 4" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
    {
      href: "/form",
      label: "فرم ساز",
      icon: (
        <svg
          className="w-5 ml-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="2"
            ry="2"
            strokeWidth={2}
          />
          <line
            x1="7"
            y1="8"
            x2="17"
            y2="8"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <line
            x1="7"
            y1="12"
            x2="17"
            y2="12"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <line
            x1="7"
            y1="16"
            x2="12"
            y2="16"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>
      ),

      children: [
        { href: "/form", label: " ساخت فرم " },
        { href: "/getforms", label: "لیست فرم ها" },
      ],
    },
    {
      href: "/tickets",
      label: "تیکت ها",
      icon: (
        <svg
          className="w-4 ml-2"
          viewBox="0 0 18 18"
          xmlns="http://www.w3.org/2000/svg"
          fill="#000000"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              d="M16 7.184C16 3.14 12.86 0 9 0S2 3.14 2 7c-1.163.597-2 1.696-2 3v2a3 3 0 0 0 3 3h1a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1 5 5 0 0 1 10 0 1 1 0 0 0-1 1v6a1 1 0 0 0 1 1v1h-2.592c-.206-.581-.756-1-1.408-1H8a1.5 1.5 0 0 0 0 3h6a2 2 0 0 0 2-2v-1.183A2.992 2.992 0 0 0 18 12v-2a2.99 2.99 0 0 0-2-2.816L-7 62"
              fill="#ffffff"
              fill-rule="evenodd"
            ></path>
          </g>
        </svg>
      ),
    },
  ];

  return (
    <aside
      className={`fixed flex overflow-auto flex-col top-0 p-2 right-0 dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen bg-gray-400 transition-all duration-300 ease-in-out z-50 border-gray-200 
        ${
          isExpanded || isMobileOpen
            ? "w-[250px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="p-2 flex justify-center bg-gray-500 rounded-lg text-white">
        MAMAD panel
      </div>
      <nav className="flex flex-col mt-6 bg-gray-400 py-6 rounded-lg gap-4">
        {links.map((link) => {
          const isActive = router.pathname === link.href;
          const hasChildren = Array.isArray(link.children);
          const isOpen = openSubmenus?.[link.label];

          return (
            <div key={link.href || link.label} className="flex flex-col">
              {hasChildren ? (
                <>
                  <div
                    onClick={() =>
                      setOpenSubmenus((prev) => ({
                        ...prev,
                        [link.label]: !prev?.[link.label],
                      }))
                    }
                    className={`flex items-center p-2 rounded-lg cursor-pointer transition-all ${
                      isOpen
                        ? "bg-gray-600 text-white"
                        : "hover:bg-gray-700 text-white"
                    }`}
                  >
                    {link.icon}
                    <span className="text-sm">{link.label}</span>
                    <svg
                      className={`ml-auto mr-1 w-4 h-4 transition-transform ${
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
                  </div>
                  {isOpen && (
                    <div className="ml-4 mt-1 flex flex-col gap-2">
                      {link.children?.map((child) => {
                        const isChildActive = router.pathname === child.href;
                        return (
                          <Link key={child.href} href={child.href}>
                            <div
                              className={`p-2 rounded-lg text-sm cursor-pointer transition-all ${
                                isChildActive
                                  ? "bg-gray-500 text-black"
                                  : "text-white hover:bg-gray-700"
                              }`}
                            >
                              {child.label}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <Link key={link.href} href={link.href}>
                  <div
                    className={`flex items-center p-2 rounded-lg cursor-pointer transition-all ${
                      isActive
                        ? "bg-gray-500 text-black"
                        : "hover:bg-gray-700 text-white"
                    }`}
                  >
                    {link.icon}
                    <span className="text-sm">{link.label}</span>
                  </div>
                </Link>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

export default AppSidebar;
