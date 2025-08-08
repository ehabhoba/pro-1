
import React, { useState } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { TestTubeDiagonal, Play, Loader, AlertTriangle, Table } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface SqlLabProps {
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

export const SqlLab: React.FC<SqlLabProps> = ({ addNotification }) => {
    const [query, setQuery] = useState('SELECT * FROM users LIMIT 10;');
    const [results, setResults] = useState<any[]>([]);
    const [columns, setColumns] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleExecuteQuery = async () => {
        setIsLoading(true);
        setError(null);
        setResults([]);
        setColumns([]);

        try {
            // This is a powerful but potentially dangerous operation.
            // In a real app, this should be heavily restricted to super-admins.
            const { data, error } = await supabase.rpc('execute_sql', { query_string: query });

            if (error) throw error;
            
            const parsedData = JSON.parse(data);
            setResults(parsedData);

            if (parsedData && parsedData.length > 0) {
                setColumns(Object.keys(parsedData[0]));
            }
            addNotification({message: `تم تنفيذ الاستعلام بنجاح. تم إرجاع ${parsedData.length} صف.`, type: 'success'});

        } catch (err: any) {
            const errorMessage = err.message || "حدث خطأ غير معروف.";
            setError(errorMessage);
            addNotification({message: `خطأ في تنفيذ الاستعلام: ${errorMessage}`, type: 'error'});
        } finally {
            setIsLoading(false);
        }
    };
    
     const renderResults = () => {
        if (isLoading) return <div className="flex justify-center items-center p-8"><Loader className="animate-spin text-primary-500" size={32}/></div>;
        if (error) return <div className="flex justify-center items-center p-8 text-red-400 bg-red-500/10 rounded-lg gap-2"><AlertTriangle /><span>{error}</span></div>;
        if (results.length === 0) return <div className="text-center p-8 text-text-secondary">لا توجد نتائج لعرضها. قم بتنفيذ استعلام.</div>;
        
        return (
            <div className="overflow-auto max-h-[50vh]">
                <table className="w-full text-sm text-right text-text-secondary">
                    <thead className="text-xs text-text-primary uppercase bg-background sticky top-0">
                        <tr>
                            {columns.map(col => <th key={col} className="px-6 py-3 truncate">{col}</th>)}
                        </tr>
                    </thead>
                    <tbody className="bg-container">
                        {results.map((item, index) => (
                            <tr key={index} className="border-b border-border-color">
                                {columns.map(col => (
                                    <td key={col} className="px-6 py-4 max-w-xs truncate">
                                        {String(item[col] ?? 'NULL')}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }


    return (
        <Card>
            <div className="flex items-center gap-2 mb-4">
                <TestTubeDiagonal className="text-primary-400" />
                <h2 className="text-xl font-bold text-text-primary">مختبر SQL</h2>
            </div>
            <p className="text-sm text-text-secondary mb-4">
                <span className="text-yellow-400 font-bold">تحذير:</span> هذه الأداة قوية جداً وتسمح بتنفيذ استعلامات SQL مباشرة على قاعدة البيانات. استخدمها بحذر.
            </p>
            <div className="font-mono bg-background p-2 rounded-lg border border-border-color">
                 <textarea
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    className="w-full h-40 bg-transparent text-green-400 border-0 focus:ring-0 resize-none p-2"
                    placeholder="اكتب استعلام SQL هنا..."
                    dir="ltr"
                 />
            </div>
            <div className="mt-4">
                <Button onClick={handleExecuteQuery} disabled={isLoading} variant="danger">
                    {isLoading ? <Loader size={16} className="animate-spin ms-2" /> : <Play size={16} className="ms-2" />}
                    تنفيذ الاستعلام
                </Button>
            </div>
            
            <div className="mt-6">
                 <div className="flex items-center gap-2 mb-4">
                    <Table className="text-primary-400" />
                    <h3 className="text-lg font-bold text-text-primary">النتائج</h3>
                 </div>
                 <div className="border border-border-color rounded-lg bg-background">
                     {renderResults()}
                 </div>
            </div>
        </Card>
    );
};