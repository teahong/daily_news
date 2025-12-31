import React, { useState, useEffect, useCallback } from 'react';
import { Category, NewsArticle, InsightData, ViewState } from './types';
import { searchNews, generateInsights } from './services/geminiService';
import { InsightModal } from './components/InsightModal';

const App: React.FC = () => {
  // State
  const [currentView, setCurrentView] = useState<ViewState>('HOME');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [customKeyword, setCustomKeyword] = useState('');
  const [searchKeyword, setSearchKeyword] = useState(''); // The actual keyword being searched
  
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);
  
  const [insightData, setInsightData] = useState<InsightData | null>(null);
  const [isInsightModalOpen, setIsInsightModalOpen] = useState(false);
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);

  const [notificationEnabled, setNotificationEnabled] = useState(false);

  // Helper to get formatted current time
  const getCurrentDate = () => {
    return new Date().toLocaleDateString('ko-KR', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric', 
      weekday: 'long' 
    });
  };

  // Notification simulation logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (notificationEnabled) {
      interval = setInterval(() => {
        const now = new Date();
        // Check if it's 7:00 AM (07:00:00 - 07:00:59)
        if (now.getHours() === 7 && now.getMinutes() === 0) {
          // In a real PWA/Native app, this would be a push notification.
          // Here we use browser Alert/Toast simulation.
          if (Notification.permission === 'granted') {
             new Notification("모닝 인사이트", { body: "오늘의 뉴스 브리핑이 준비되었습니다." });
          } else {
             alert("📢 딩동! 오전 7시 뉴스 브리핑이 도착했습니다.");
          }
        }
      }, 60000); // Check every minute
    }
    return () => clearInterval(interval);
  }, [notificationEnabled]);

  // Request notification permission
  const toggleNotification = () => {
    if (!notificationEnabled) {
      if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission();
      }
    }
    setNotificationEnabled(!notificationEnabled);
  };

  // Handlers
  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
    if (category !== Category.OTHER) {
      performSearch(category);
    } else {
      setCustomKeyword(''); // Reset for input
      setCurrentView('NEWS_LIST');
    }
  };

  const performSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    setCurrentView('NEWS_LIST');
    setIsLoadingNews(true);
    setArticles([]); // clear previous
    
    try {
      const results = await searchNews(keyword);
      setArticles(results);
    } catch (error) {
      console.error(error);
      alert("뉴스를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setIsLoadingNews(false);
    }
  };

  const handleCustomSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (customKeyword.trim()) {
      performSearch(customKeyword);
    }
  };

  const handleOpenInsight = async () => {
    setIsInsightModalOpen(true);
    
    // If we already have data for this keyword, don't refetch unless forced
    // For simplicity, we fetch fresh insights every time the button is clicked to ensure they match current articles
    setIsLoadingInsight(true);
    try {
      const data = await generateInsights(searchKeyword, articles.slice(0, 10)); // Limit to top 10 for context window efficiency
      setInsightData(data);
    } catch (error) {
      console.error(error);
      alert("인사이트를 생성하지 못했습니다.");
      setIsInsightModalOpen(false);
    } finally {
      setIsLoadingInsight(false);
    }
  };

  const goHome = () => {
    setCurrentView('HOME');
    setArticles([]);
    setInsightData(null);
    setSelectedCategory(null);
  };

  // --- Renders ---

  const renderHome = () => (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900">
      {/* Spline Background */}
      <div className="absolute inset-0 z-0">
        <iframe 
          src='https://my.spline.design/visionosiconsin3d-52OSOs8zX1dmcL9ZOdlicyvY/' 
          frameBorder='0' 
          width='100%' 
          height='100%'
          title="3D Background"
          className="w-full h-full"
        />
      </div>

      {/* Overlay Content */}
      <div className="relative z-10 flex flex-col h-full pointer-events-none">
        
        {/* Header */}
        <header className="px-6 py-6 flex justify-between items-center pointer-events-auto">
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-xl">
            <h1 className="text-xl font-bold text-white">모닝 인사이트</h1>
            <p className="text-xs text-gray-200 mt-0.5">{getCurrentDate()}</p>
          </div>
          <button 
            onClick={toggleNotification}
            className={`p-3 rounded-full transition-all border border-white/20 backdrop-blur-md shadow-xl ${notificationEnabled ? 'bg-blue-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            <svg className="w-6 h-6" fill={notificationEnabled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
        </header>

        {/* Spacer to push content down */}
        <div className="flex-1" />

        {/* Main Selection Area - Floating at bottom */}
        <main className="w-full max-w-5xl mx-auto px-6 pb-12 pointer-events-none">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pointer-events-auto">
             {/* Card 1 */}
             <button 
                onClick={() => handleCategorySelect(Category.AI)}
                className="group relative overflow-hidden bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20 shadow-2xl hover:bg-white/20 transition-all hover:-translate-y-1 text-left"
             >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center text-2xl">🤖</div>
                    <div>
                        <h3 className="text-lg font-bold text-white">인공지능</h3>
                        <p className="text-sm text-gray-300">최신 트렌드 파악</p>
                    </div>
                </div>
             </button>

             {/* Card 2 */}
             <button 
                onClick={() => handleCategorySelect(Category.EDUCATION)}
                className="group relative overflow-hidden bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20 shadow-2xl hover:bg-white/20 transition-all hover:-translate-y-1 text-left"
             >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center text-2xl">🎓</div>
                    <div>
                        <h3 className="text-lg font-bold text-white">교육</h3>
                        <p className="text-sm text-gray-300">미래 교육 뉴스</p>
                    </div>
                </div>
             </button>

             {/* Card 3 */}
             <button 
                onClick={() => handleCategorySelect(Category.OTHER)}
                className="group relative overflow-hidden bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20 shadow-2xl hover:bg-white/20 transition-all hover:-translate-y-1 text-left"
             >
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center text-2xl">🔍</div>
                    <div>
                        <h3 className="text-lg font-bold text-white">직접 검색</h3>
                        <p className="text-sm text-gray-300">키워드 입력</p>
                    </div>
                </div>
             </button>
          </div>
          
          {notificationEnabled && (
             <div className="mt-6 pointer-events-auto bg-blue-600/90 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-medium shadow-lg animate-fade-in-up text-center w-fit mx-auto border border-blue-400/30">
               🔔 매일 오전 7시에 뉴스 브리핑이 발송됩니다
             </div>
          )}
        </main>
      </div>
    </div>
  );

  const renderNewsList = () => (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white/90 backdrop-blur-md z-20 px-4 py-4 border-b border-gray-100">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button onClick={goHome} className="p-2 -ml-2 text-gray-500 hover:text-gray-900">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <h1 className="text-lg font-bold text-gray-800 truncate">
             {selectedCategory === Category.OTHER && !searchKeyword ? '키워드 검색' : `#${searchKeyword}`}
          </h1>

          <div className="w-8"></div> {/* Spacer for center alignment */}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full p-4">
        
        {/* Search Bar for Other Category */}
        {selectedCategory === Category.OTHER && (
          <form onSubmit={handleCustomSearch} className="mb-6">
             <div className="relative">
                <input 
                  type="text" 
                  value={customKeyword}
                  onChange={(e) => setCustomKeyword(e.target.value)}
                  placeholder="관심있는 키워드를 입력하세요"
                  className="w-full p-4 pr-12 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                />
                <button 
                  type="submit"
                  disabled={!customKeyword.trim()}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-purple-600 text-white rounded-lg disabled:opacity-50 hover:bg-purple-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
             </div>
          </form>
        )}

        {/* Loading State - Full Screen with Image */}
        {isLoadingNews && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
            {/* Background Image Layer */}
            <div className="absolute inset-0 bg-gray-900">
              <img 
                // Using a generic 'man reading newspaper with coffee' image from Unsplash
                // w=300 for downsizing (low bandwidth)
                // q=60 for quality reduction
                src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=60&w=300&auto=format&fit=crop" 
                alt="News Searching Background" 
                className="w-full h-full object-cover opacity-80 blur-md scale-105"
              />
              <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>
            </div>

            {/* Content Layer */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 animate-fade-in-up">
              <div className="w-16 h-16 mb-6 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">뉴스를 검색 중입니다</h2>
              <p className="text-gray-200 text-lg font-light">
                조금만 기다려주세요.
              </p>
            </div>
          </div>
        )}

        {/* Article List */}
        {!isLoadingNews && articles.length > 0 && (
          <div className="space-y-4 pb-20">
             <p className="text-sm text-gray-500 mb-2 px-1">최근 24시간 검색 결과 ({articles.length}건)</p>
             {articles.map((article, index) => (
               <a 
                key={index} 
                href={article.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="block bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all active:bg-gray-50 group"
               >
                 <div className="flex justify-between items-start gap-3">
                   <h3 className="font-medium text-gray-900 leading-snug group-hover:text-blue-700">
                     {article.title}
                   </h3>
                   <svg className="w-5 h-5 text-gray-300 flex-shrink-0 mt-0.5 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                   </svg>
                 </div>
                 <div className="mt-3 flex items-center text-xs text-gray-400 gap-2">
                   <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-medium">{article.source || '뉴스'}</span>
                   <span>•</span>
                   <span>{article.publishedTime || '최신'}</span>
                 </div>
               </a>
             ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoadingNews && articles.length === 0 && searchKeyword && (
          <div className="text-center py-20 text-gray-500">
             <p className="text-lg">검색 결과가 없습니다.</p>
             <p className="text-sm mt-2">다른 키워드로 검색해보세요.</p>
          </div>
        )}

      </main>

      {/* Floating Action Button for Insights */}
      {!isLoadingNews && articles.length > 0 && (
        <div className="fixed bottom-6 right-6 z-30">
          <button
            onClick={handleOpenInsight}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-3 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all active:scale-95 font-medium"
          >
            <span className="text-xl">✨</span>
            <span>AI 인사이트</span>
          </button>
        </div>
      )}

      <InsightModal 
        isOpen={isInsightModalOpen}
        onClose={() => setIsInsightModalOpen(false)}
        data={insightData}
        isLoading={isLoadingInsight}
      />
    </div>
  );

  return (
    <>
      {currentView === 'HOME' ? renderHome() : renderNewsList()}
    </>
  );
};

export default App;