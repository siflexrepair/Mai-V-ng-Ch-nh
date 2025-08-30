/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { generateCostumeImage } from './services/geminiService';
import PolaroidCard from './components/PolaroidCard';
import Lightbox from './components/Lightbox';
import { createAlbumPage } from './lib/albumUtils';
import Footer from './components/Footer';

const STYLES = [
    'Áo dài Cờ đỏ Sao vàng',
    'Áo dài Trắng Tinh khôi',
    'Cổ phục Hoàng triều',
    'Trang phục Dân tộc H\'Mông',
    'Áo bà ba Đồng quê',
    'Trang phục Lính Giải phóng',
    'Áo Tứ Thân',
    'Trang phục Dân tộc Chăm',
    'Trang phục Quan họ Bắc Ninh',
    'Dưới lá cờ tổ quốc'
];


// Pre-defined positions for a scattered look on desktop
const POSITIONS = [
    { top: '2%', left: '8%', rotate: -8 },
    { top: '5%', left: '65%', rotate: 5 },
    { top: '35%', left: '75%', rotate: 12 },
    { top: '1%', left: '35%', rotate: 10 },
    { top: '50%', left: '55%', rotate: -12 },
    { top: '48%', left: '28%', rotate: -3 },
    { top: '38%', left: '2%', rotate: 6 },
    { top: '65%', left: '70%', rotate: -5 },
    { top: '65%', left: '40%', rotate: 15 },
    { top: '20%', left: '20%', rotate: -15 },
];

const GHOST_POLAROIDS_CONFIG = [
  { initial: { x: "-150%", y: "-100%", rotate: -30 }, transition: { delay: 0.2 } },
  { initial: { x: "150%", y: "-80%", rotate: 25 }, transition: { delay: 0.4 } },
  { initial: { x: "-120%", y: "120%", rotate: 45 }, transition: { delay: 0.6 } },
  { initial: { x: "180%", y: "90%", rotate: -20 }, transition: { delay: 0.8 } },
  { initial: { x: "0%", y: "-200%", rotate: 0 }, transition: { delay: 0.5 } },
  { initial: { x: "100%", y: "150%", rotate: 10 }, transition: { delay: 0.3 } },
  { initial: { x: "-180%", y: "-50%", rotate: 15 }, transition: { delay: 0.7 } },
  { initial: { x: "200%", y: "20%", rotate: -10 }, transition: { delay: 0.9 } },
  { initial: { x: "80%", y: "-150%", rotate: 20 }, transition: { delay: 0.65 } },
  { initial: { x: "-200%", y: "150%", rotate: 30 }, transition: { delay: 0.35 } },
];


type ImageStatus = 'waiting' | 'generating' | 'done' | 'error';
interface GeneratedImage {
    status: ImageStatus;
    url?: string;
    error?: string;
}

const primaryButtonClasses = "font-sriracha text-xl text-center text-black bg-yellow-400 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:-rotate-2 hover:bg-yellow-300 shadow-[2px_2px_0px_2px_rgba(0,0,0,0.2)]";
const secondaryButtonClasses = "font-sriracha text-xl text-center text-white bg-white/10 backdrop-blur-sm border-2 border-white/80 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:rotate-2 hover:bg-white hover:text-black";

const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
        const media = window.matchMedia(query);
        if (media.matches !== matches) {
            setMatches(media.matches);
        }
        const listener = () => setMatches(media.matches);
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
    }, [matches, query]);
    return matches;
};

const getPromptForStyle = (style: string): string => {
    const basePrompt = `Place the person from this photo into the described Vietnamese attire, keeping their facial features, hair, and body shape identical to the original photo. The person should appear as if they are genuinely wearing the attire. If the person is male, dress them in appropriate male attire for the style. If female, dress them in appropriate female attire. The output must be a high-quality, photorealistic image.`;

    switch (style) {
        case 'Áo dài Cờ đỏ Sao vàng':
            return `${basePrompt} The attire is a Vietnamese 'Áo dài' designed with the pattern of the Vietnamese flag: a red background with a large yellow star. The setting should be celebratory, perhaps in a significant location like Ba Đình Square in Hanoi.`;
        case 'Áo dài Trắng Tinh khôi':
            return `${basePrompt} The attire is a pure, elegant white 'Áo dài', often associated with Vietnamese schoolgirls, symbolizing purity and grace. The background should be a serene, beautiful Vietnamese landscape, like a schoolyard with poinciana trees or a peaceful temple garden.`;
        case 'Cổ phục Hoàng triều':
            return `${basePrompt} The attire is an ancient Vietnamese royal costume ('Cổ phục' or 'Áo Gấm') from the Nguyen or Le dynasty. It should be ornate, detailed, and luxurious. The setting should be inside the Imperial City of Hue or a similar historical palace.`;
        case 'Trang phục Dân tộc H\'Mông':
            return `${basePrompt} The attire is the traditional costume of the H'Mông ethnic people of Northern Vietnam. It should be vibrant, colorful, with intricate patterns, embroidery, and silver jewelry. The background should be the mountainous region of Sapa or Hà Giang.`;
        case 'Áo bà ba Đồng quê':
            return `${basePrompt} The attire is a simple, traditional Southern Vietnamese farmer's outfit ('Áo bà ba'), typically made of silk, paired with a conical hat ('Nón lá'). The person should be in a rustic countryside setting, like a rice paddy field, a monkey bridge, or a boat on the Mekong Delta.`;
        case 'Trang phục Lính Giải phóng':
            return `${basePrompt} The attire is the uniform of a Vietnamese liberation soldier ('Lính Giải phóng'), with a green tunic, trousers, and a helmet with a star. The setting should be historical and respectful, like a jungle path or an old military outpost.`;
        case 'Áo Tứ Thân':
            return `${basePrompt} The attire is a traditional Northern Vietnamese 'Áo Tứ Thân', a four-part flowing tunic in a dark, earthy color, worn over a vibrant 'yếm' (bodice) and a long black skirt. The person should be wearing a 'nón quai thao' (a large, flat palm hat). The setting is a rustic village in the Red River Delta, with a banyan tree or a communal pond in the background.`;
        case 'Trang phục Dân tộc Chăm':
            return `${basePrompt} The attire is the traditional costume of the Cham ethnic people. It should feature an elegant, long-sleeved tunic and a matching sarong made of silk with intricate, traditional Cham patterns. The setting should be in front of ancient, weathered Cham temple towers in Ninh Thuận or Bình Thuận province, under a bright sun.`;
        case 'Trang phục Quan họ Bắc Ninh':
            return `${basePrompt} The attire is the elaborate costume of a Quan họ folk singer from Bắc Ninh. For a female subject, it should include multiple layers of dresses, a black turban, and the iconic large, flat 'nón quai thao'. The setting should be on a dragon boat on a river during a spring festival, capturing the spirit of this traditional musical art form.`;
        case 'Dưới lá cờ tổ quốc':
            return `${basePrompt} The person, wearing a simple, clean white shirt and dark-colored trousers, looks up with a serene, proud, and emotional expression. They have a bright, natural smile and smooth, glowing skin. The setting is the historic Ba Dinh Square in Hanoi. Behind them, a large red Vietnamese flag with a yellow star flutters majestically in the wind. The atmosphere is solemn and patriotic.`;
        default:
            return basePrompt;
    }
};


function App() {
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [generatedImages, setGeneratedImages] = useState<Record<string, GeneratedImage>>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const [appState, setAppState] = useState<'idle' | 'image-uploaded' | 'generating' | 'results-shown'>('idle');
    const [selectedImage, setSelectedImage] = useState<{ url: string; caption: string } | null>(null);
    const dragAreaRef = useRef<HTMLDivElement>(null);
    const isMobile = useMediaQuery('(max-width: 768px)');


    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
                setAppState('image-uploaded');
                setGeneratedImages({}); // Clear previous results
            };
            reader.readAsDataURL(file);
        }
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage) return;

        setIsLoading(true);
        setAppState('generating');
        
        const initialImages: Record<string, GeneratedImage> = {};
        STYLES.forEach(style => {
            initialImages[style] = { status: 'waiting' };
        });
        setGeneratedImages(initialImages);

        const concurrencyLimit = 2; // Process two styles at a time
        const stylesQueue = [...STYLES];

        const processStyle = async (style: string) => {
            setGeneratedImages(prev => ({
                ...prev,
                [style]: { status: 'generating' },
            }));

            try {
                const prompt = getPromptForStyle(style);
                const resultUrl = await generateCostumeImage(uploadedImage, prompt, style);
                setGeneratedImages(prev => ({
                    ...prev,
                    [style]: { status: 'done', url: resultUrl },
                }));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
                setGeneratedImages(prev => ({
                    ...prev,
                    [style]: { status: 'error', error: errorMessage },
                }));
                console.error(`Failed to generate image for ${style}:`, err);
            }
        };

        const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (stylesQueue.length > 0) {
                const style = stylesQueue.shift();
                if (style) {
                    await processStyle(style);
                }
            }
        });

        await Promise.all(workers);

        setIsLoading(false);
        setAppState('results-shown');
    };

    const handleRegenerateStyle = async (style: string) => {
        if (!uploadedImage) return;

        // Prevent re-triggering if a generation is already in progress
        if (generatedImages[style]?.status === 'generating') {
            return;
        }
        
        console.log(`Regenerating image for ${style}...`);

        // Set the specific style to 'generating' to show the loading spinner
        setGeneratedImages(prev => ({
            ...prev,
            [style]: { status: 'generating' },
        }));

        // Call the generation service for the specific style
        try {
            const prompt = getPromptForStyle(style);
            const resultUrl = await generateCostumeImage(uploadedImage, prompt, style);
            setGeneratedImages(prev => ({
                ...prev,
                [style]: { status: 'done', url: resultUrl },
            }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setGeneratedImages(prev => ({
                ...prev,
                [style]: { status: 'error', error: errorMessage },
            }));
            console.error(`Failed to regenerate image for ${style}:`, err);
        }
    };
    
    const handleReset = () => {
        setUploadedImage(null);
        setGeneratedImages({});
        setAppState('idle');
    };

    const handleDownloadIndividualImage = (style: string) => {
        const image = generatedImages[style];
        if (image?.status === 'done' && image.url) {
            const link = document.createElement('a');
            link.href = image.url;
            link.download = `trang-phuc-2-9-${style.toLowerCase().replace(/ /g, '-')}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleDownloadAlbum = async () => {
        setIsDownloading(true);
        try {
            const imageData = Object.entries(generatedImages)
                .filter(([, image]) => image.status === 'done' && image.url)
                .reduce((acc, [style, image]) => {
                    acc[style] = image!.url!;
                    return acc;
                }, {} as Record<string, string>);

            if (Object.keys(imageData).length < STYLES.length) {
                alert("Please wait for all images to finish generating before downloading the album.");
                return;
            }

            const albumDataUrl = await createAlbumPage(imageData);

            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = 'trang-phuc-2-9-album.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error("Failed to create or download album:", error);
            alert("Sorry, there was an error creating your album. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleCardClick = (url: string, caption: string) => {
        setSelectedImage({ url, caption });
    };

    return (
        <main className="bg-black text-neutral-200 min-h-screen w-full flex flex-col items-center justify-center p-4 pb-24 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-full bg-grid-white/[0.05]"></div>
            
            <div className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0">
                <div className="text-center mb-10">
                    <h1 className="text-5xl md:text-7xl font-lobster font-bold text-neutral-100">Trang phục Mừng Lễ 2/9</h1>
                    <p className="font-sriracha text-neutral-300 mt-4 text-xl tracking-wide">Hòa mình vào không khí Lễ Quốc Khánh 2/9.</p>
                </div>

                {appState === 'idle' && (
                     <div className="relative flex flex-col items-center justify-center w-full">
                        {/* Ghost polaroids for intro animation */}
                        {GHOST_POLAROIDS_CONFIG.map((config, index) => (
                             <motion.div
                                key={index}
                                className="absolute w-80 h-[26rem] rounded-md p-4 bg-neutral-100/10 blur-sm"
                                initial={config.initial}
                                animate={{
                                    x: "0%", y: "0%", rotate: (Math.random() - 0.5) * 20,
                                    scale: 0,
                                    opacity: 0,
                                }}
                                transition={{
                                    ...config.transition,
                                    ease: "circOut",
                                    duration: 2,
                                }}
                            />
                        ))}
                        <motion.div
                             initial={{ opacity: 0, scale: 0.8 }}
                             animate={{ opacity: 1, scale: 1 }}
                             transition={{ delay: 2, duration: 0.8, type: 'spring' }}
                             className="flex flex-col items-center"
                        >
                            <label htmlFor="file-upload" className="cursor-pointer group transform hover:scale-105 transition-transform duration-300">
                                 <PolaroidCard 
                                     caption="Bấm để bắt đầu"
                                     status="done"
                                 />
                            </label>
                            <input id="file-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                            <p className="mt-8 font-sriracha text-neutral-500 text-center max-w-xs text-lg">
                                Bấm vào ảnh để tải lên và bắt đầu hành trình của bạn.
                            </p>
                        </motion.div>
                    </div>
                )}

                {appState === 'image-uploaded' && uploadedImage && (
                    <div className="flex flex-col items-center gap-6">
                         <PolaroidCard 
                            imageUrl={uploadedImage} 
                            caption="Ảnh của bạn" 
                            status="done"
                         />
                         <div className="flex items-center gap-4 mt-4">
                            <button onClick={handleReset} className={secondaryButtonClasses}>
                                Đổi ảnh khác
                            </button>
                            <button onClick={handleGenerateClick} className={primaryButtonClasses}>
                                Tạo ảnh
                            </button>
                         </div>
                    </div>
                )}

                {(appState === 'generating' || appState === 'results-shown') && (
                     <>
                        {isMobile ? (
                            <div className="w-full max-w-sm flex-1 overflow-y-auto mt-4 space-y-8 p-4">
                                {STYLES.map((style) => (
                                    <div key={style} className="flex justify-center">
                                         <PolaroidCard
                                            caption={style}
                                            status={generatedImages[style]?.status || 'waiting'}
                                            imageUrl={generatedImages[style]?.url}
                                            error={generatedImages[style]?.error}
                                            onShake={handleRegenerateStyle}
                                            onDownload={handleDownloadIndividualImage}
                                            onClick={handleCardClick}
                                            isMobile={isMobile}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div ref={dragAreaRef} className="relative w-full max-w-6xl h-[800px] mt-4">
                                {STYLES.map((style, index) => {
                                    const { top, left, rotate } = POSITIONS[index];
                                    return (
                                        <motion.div
                                            key={style}
                                            className="absolute cursor-grab active:cursor-grabbing"
                                            style={{ top, left }}
                                            initial={{ opacity: 0, scale: 0.5, y: 100, rotate: 0 }}
                                            animate={{ 
                                                opacity: 1, 
                                                scale: 1, 
                                                y: 0,
                                                rotate: `${rotate}deg`,
                                            }}
                                            transition={{ type: 'spring', stiffness: 100, damping: 20, delay: index * 0.15 }}
                                        >
                                            <PolaroidCard 
                                                dragConstraintsRef={dragAreaRef}
                                                caption={style}
                                                status={generatedImages[style]?.status || 'waiting'}
                                                imageUrl={generatedImages[style]?.url}
                                                error={generatedImages[style]?.error}
                                                onShake={handleRegenerateStyle}
                                                onDownload={handleDownloadIndividualImage}
                                                onClick={handleCardClick}
                                                isMobile={isMobile}
                                            />
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                         <div className="h-20 mt-4 flex items-center justify-center">
                            {appState === 'results-shown' && (
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                    <button 
                                        onClick={handleDownloadAlbum} 
                                        disabled={isDownloading} 
                                        className={`${primaryButtonClasses} disabled:opacity-50 disabled:cursor-not-allowed`}
                                    >
                                        {isDownloading ? 'Đang tạo Album...' : 'Tải Album'}
                                    </button>
                                    <button onClick={handleReset} className={secondaryButtonClasses}>
                                        Làm lại từ đầu
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
            <Lightbox 
                isOpen={!!selectedImage}
                onClose={() => setSelectedImage(null)}
                imageUrl={selectedImage?.url}
                caption={selectedImage?.caption}
            />
            <Footer />
        </main>
    );
}

export default App;