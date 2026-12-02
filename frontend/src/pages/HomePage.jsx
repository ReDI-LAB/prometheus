import { useNavigate } from "react-router-dom";
import ActionCard from "../components/ActionCard";
import homeBg from "../assets/home-bg.png";
import cardAttendance from "../assets/card-attendance.jpg";
import cardPhone from "../assets/card-phone.jpg";
import cardMember from "../assets/card-member.jpg";
import approvalIcon from "../assets/icon-approval.svg";
import phoneIcon from "../assets/icon-phone.svg";
import memberIcon from "../assets/icon-member.svg";

/**
 * HomePage Component
 * Landing portal displaying the Figma bokeh backdrop, welcome header, and 3 ActionCards.
 */
export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div
      className="flex-1 w-full bg-cover bg-center bg-no-repeat flex flex-col items-center justify-start px-6"
      style={{ backgroundImage: `url(${homeBg})` }}
    >
      {/* Welcome Headline & Subtitle*/}
      <div className="text-center py-[90px]">
        <h1 className="font-bold text-[#05619A] tracking-tight mb-2">
          Willkommen im Team-Portal
        </h1>
        <p className="text-[2.25rem] font-medium text-black">
          Schnellzugriff auf Ihre täglichen Tools
        </p>
      </div>

      {/* 3 Primary Navigation Cards */}
      <nav aria-label="Hauptfunktionen" className="w-full max-w-6xl">
        <ul className="flex flex-wrap justify-center gap-20">
          {/* Card 1: Anwesenheiten */}
          <ActionCard
            title="Anwesenheiten"
            subtitle="Tägliche Anwesenheit erfassen"
            image={cardAttendance}
            onClick={() => navigate("/bab")}
            icon={approvalIcon}
          />

          {/* Card 2: Telefondoku */}
          <ActionCard
            title="Telefondoku"
            subtitle="Telefonate und Notizen dokumentieren"
            image={cardPhone}
            onClick={() => navigate("/phone-log")}
            icon={phoneIcon}
          />

          {/* Card 3: Neues Mitglied */}
          <ActionCard
            title="Neues Mitglied"
            subtitle="Mitglied hinzufügen"
            image={cardMember}
            onClick={() => navigate("/members/new")}
            icon={memberIcon}
          />
        </ul>
      </nav>
    </div>
  );
}
