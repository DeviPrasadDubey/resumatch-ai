import fitz
import re
import io
from docx import Document
from typing import Optional

class ResumeParser:

    def parse_pdf(self, file_bytes: bytes) -> str:
        text = ""
        try:
            pdf = fitz.open(stream=file_bytes, filetype="pdf")
            for page in pdf:
                text += page.get_text("text") + "\n"
            pdf.close()
        except Exception as e:
            raise ValueError(f"PDF parsing failed: {str(e)}")
        return self._clean_text(text)

    def parse_docx(self, file_bytes: bytes) -> str:
        text = ""
        try:
            doc = Document(io.BytesIO(file_bytes))
            for para in doc.paragraphs:
                if para.text.strip():
                    text += para.text + "\n"
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            text += cell.text + " "
                    text += "\n"
        except Exception as e:
            raise ValueError(f"DOCX parsing failed: {str(e)}")
        return self._clean_text(text)

    def parse_txt(self, file_bytes: bytes) -> str:
        try:
            text = file_bytes.decode("utf-8", errors="ignore")
        except:
            text = file_bytes.decode("latin-1", errors="ignore")
        return self._clean_text(text)

    def _clean_text(self, text: str) -> str:
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r'[ \t]{2,}', ' ', text)
        text = re.sub(r'[^\x00-\x7F]+', ' ', text)
        return text.strip()

    def extract_sections(self, text: str) -> dict:
        sections = {
            "contact": "",
            "summary": "",
            "experience": "",
            "education": "",
            "skills": "",
            "projects": "",
            "certifications": ""
        }
        section_patterns = {
            "summary":        r"(summary|objective|profile|about)",
            "experience":     r"(experience|work|employment|history|career)",
            "education":      r"(education|academic|qualification|degree)",
            "skills":         r"(skills|technologies|tools|competencies|expertise)",
            "projects":       r"(projects|portfolio|work samples)",
            "certifications": r"(certif|license|credential|course)"
        }
        lines = text.split('\n')
        current_section = "contact"
        for line in lines:
            line_lower = line.lower().strip()
            matched = False
            for section, pattern in section_patterns.items():
                if re.search(pattern, line_lower) and len(line.strip()) < 40:
                    current_section = section
                    matched = True
                    break
            if not matched:
                sections[current_section] += line + "\n"
        return sections

    def extract_contact_info(self, text: str) -> dict:
        contact = {}
        email = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
        if email:
            contact['email'] = email.group()
        phone = re.search(r'(\+91|0)?[\s\-]?[6-9]\d{9}|(\+\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}', text)
        if phone:
            contact['phone'] = phone.group().strip()
        linkedin = re.search(r'linkedin\.com/in/[\w\-]+', text, re.IGNORECASE)
        if linkedin:
            contact['linkedin'] = linkedin.group()
        github = re.search(r'github\.com/[\w\-]+', text, re.IGNORECASE)
        if github:
            contact['github'] = github.group()
        lines = text.split('\n')
        if lines:
            contact['name'] = lines[0].strip()
        return contact

    def extract_skills(self, text: str) -> list:
        SKILL_KEYWORDS = [
            "python","java","javascript","typescript","c++","c#","ruby","go","rust","php","swift","kotlin",
            "react","angular","vue","nextjs","nodejs","express","django","flask","fastapi","spring","laravel",
            "sql","mysql","postgresql","mongodb","redis","elasticsearch","sqlite","oracle","cassandra",
            "aws","azure","gcp","docker","kubernetes","terraform","ansible","jenkins","github actions","ci/cd",
            "machine learning","deep learning","nlp","computer vision","tensorflow","pytorch","scikit-learn",
            "pandas","numpy","matplotlib","seaborn","tableau","power bi","excel","looker","databricks",
            "spark","hadoop","airflow","kafka","dbt","snowflake","bigquery","redshift",
            "git","linux","bash","rest api","graphql","microservices","agile","scrum",
            "html","css","tailwind","bootstrap","figma","photoshop",
            "data analysis","data science","statistics","probability","a/b testing",
        ]
        text_lower = text.lower()
        found = []
        for skill in SKILL_KEYWORDS:
            if skill in text_lower:
                found.append(skill)
        return list(set(found))

    def get_word_count(self, text: str) -> int:
        return len(text.split())

    def get_years_of_experience(self, text: str) -> float:
        patterns = [
            r'(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)',
            r'(experience|exp)[:\s]+(\d+)\+?\s*years?',
        ]
        for pattern in patterns:
            match = re.search(pattern, text.lower())
            if match:
                nums = re.findall(r'\d+', match.group())
                if nums:
                    return float(nums[0])
        date_pattern = r'\b(19|20)\d{2}\b'
        years = re.findall(date_pattern, text)
        if len(years) >= 2:
            years = sorted([int(y) for y in years])
            return float(years[-1] - years[0])
        return 0.0

resume_parser = ResumeParser()
