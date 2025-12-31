export interface DeadlineHistory {
    deadline: string;
    index: number;
    isOriginal: boolean;
    isCurrent: boolean;
    date: Date;
    formattedDate: string;
  }
  
  export function parseDeadlineHistory(deadlineString: string | null): DeadlineHistory[] {
    if (!deadlineString) return [];
    
    const deadlines = deadlineString.split('|');
    return deadlines.map((deadline, index) => {
      const date = new Date(deadline);
      return {
        deadline,
        index,
        isOriginal: index === 0,
        isCurrent: index === deadlines.length - 1,
        date,
        formattedDate: date.toLocaleString('fa-IR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
  }
  
  export function getCurrentDeadline(deadlineString: string | null): string | null {
    if (!deadlineString) return null;
    const parts = deadlineString.split('|');
    return parts[parts.length - 1];
  }
  
  export function getOriginalDeadline(deadlineString: string | null): string | null {
    if (!deadlineString) return null;
    const parts = deadlineString.split('|');
    return parts[0];
  }
  
  export function calculateTotalDelay(deadlineString: string | null): {
    hours: number;
    days: number;
    formatted: string;
  } {
    if (!deadlineString) return { hours: 0, days: 0, formatted: '0 ساعت' };
    
    const deadlines = deadlineString.split('|');
    if (deadlines.length <= 1) return { hours: 0, days: 0, formatted: '0 ساعت' };
    
    let totalMs = 0;
    for (let i = 1; i < deadlines.length; i++) {
      const prev = new Date(deadlines[i - 1]);
      const curr = new Date(deadlines[i]);
      totalMs += curr.getTime() - prev.getTime();
    }
    
    const hours = Math.round(totalMs / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    
    let formatted = '';
    if (days > 0) {
      formatted += `${days} روز `;
    }
    if (remainingHours > 0) {
      formatted += `${remainingHours} ساعت`;
    }
    
    return { hours, days, formatted: formatted.trim() || '0 ساعت' };
  }