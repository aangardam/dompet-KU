import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { TWallet } from "../../master/wallets/interfaces/wallets";
import { useState } from "react";
import { ScrollArea, ScrollBar } from "@/shared/components/ui/scroll-area";

type DataWalletProps = {
    selected: TWallet | null;
    monthNames: string[];
};

const DataWallet = ({ selected, monthNames }: DataWalletProps) => {
    const now = new Date();
    const currentMonth = now.getMonth(); // 0 = Jan

    const availableMonths = monthNames.slice(0, currentMonth + 4);
    const [activeTab, setActiveTab] = useState<string>(
        availableMonths[availableMonths.length - 1] ?? monthNames[0] ?? ""
    );

    return (
        <Tabs 
            value={activeTab} 
            onValueChange={(value) => setActiveTab(value)}
        >
            <TabsList>
                {availableMonths.map((m, index) => (
                    <TabsTrigger 
                        key={index} 
                        value={m} 
                        className="px-4 py-2"
                    >
                        {m}
                    </TabsTrigger>
                ))}
            </TabsList>
            {availableMonths.map((m) => (
                <TabsContent key={m} value={m} className="mt-4">
                    <h3 className="font-bold mb-2">Transaksi {m}</h3>
                    {selected ? (
                        <p>
                            Menampilkan transaksi untuk wallet{" "}
                            <span className="font-semibold">{selected.name}</span> bulan {m}.
                        </p>
                    ) : (
                        <p className="text-muted-foreground">
                            Pilih wallet untuk melihat transaksi.
                        </p>
                    )}
                </TabsContent>
            ))}
        </Tabs>
    );
};

export default DataWallet;
