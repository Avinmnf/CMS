import Image from "next/image";

type FolderGalleryProps = {
  folders: string[];
  selectedFolder: string;
  setSelectedFolder: (folder: string) => void;
  images: { url: string; fileName: string }[];
  onImageSelect: (url: string) => void;
};

export default function FolderGallery({
  folders,
  selectedFolder,
  setSelectedFolder,
  images,
  onImageSelect,
}: FolderGalleryProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Folder Buttons */}
      <div className="flex flex-wrap gap-3">
        {folders.map((folder) => (
          <button
            key={folder}
            onClick={() => setSelectedFolder(folder)}
            className={`flex flex-col items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all duration-200 min-w-[100px] 
              ${
                folder === selectedFolder
                  ? 'border-blue-500 bg-blue-100 text-blue-700'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
              }`}
          >
            <div className="w-10 h-10 flex items-center justify-center">
              <svg
                className="w-8 h-8"
                viewBox="0 0 58 58"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
              >
                <path
                  fill="#EFCE4A"
                  d="M46.324,52.5H1.565c-1.03,0-1.779-0.978-1.51-1.973l10.166-27.871 
                  c0.184-0.682,0.803-1.156,1.51-1.156H56.49c1.03,0,1.51,0.984,1.51,1.973L47.834,51.344C47.65,52.026,47.031,52.5,46.324,52.5z"
                />
                <path
                  fill="#EBBA16"
                  d="M50.268,12.5H25l-5-7H1.732C0.776,5.5,0,6.275,0,7.232V49.96
                  c0.069,0.002,0.138,0.006,0.205,0.01l10.015-27.314c0.184-0.683,0.803-1.156,1.51-1.156H52v-7.268
                  C52,13.275,51.224,12.5,50.268,12.5z"
                />
              </svg>
            </div>
            {folder}
          </button>
        ))}
      </div>

      {/* Images Section */}
      <div className="text-center">
        {images.length === 0 ? (
          <h3 className="text-lg font-medium text-gray-500 mb-2">هیچ تصویری یافت نشد :(</h3>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-4 gap-3">
            {images.map(({ url, fileName }) => (
              <div
                key={url}
                onClick={() => onImageSelect(url)}
                className="group cursor-pointer relative bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-blue-400 transition-all duration-200"
              >
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  <Image
                    src={url}
                    width={320}
                    height={340}
                    alt={fileName}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
                <div className="p-2 bg-white">
                  <p className="text-xs text-gray-700 truncate font-medium" title={fileName}>
                    {fileName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
