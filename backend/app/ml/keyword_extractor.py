import re
from sklearn.feature_extraction.text import TfidfVectorizer
from typing import List, Dict
import numpy as np

TECH_SKILLS = [
    "python","java","javascript","typescript","c++","c#","ruby","go","rust","php","swift","kotlin",
    "react","angular","vue","nextjs","nodejs","express","django","flask","fastapi","spring",
    "sql","mysql","postgresql","mongodb","redis","elasticsearch","sqlite","oracle","cassandra",
    "aws","azure","gcp","docker","kubernetes","terraform","ansible","jenkins","ci/cd",
    "machine learning","deep learning","nlp","computer vision","tensorflow","pytorch","scikit-learn",
    "pandas","numpy","matplotlib","tableau","power bi","excel","looker","databricks",
    "spark","hadoop","airflow","kafka","dbt","snowflake","bigquery","redshift",
    "git","linux","bash","rest api","graphql","microservices","agile","scrum",
    "html","css","tailwind","bootstrap","figma","data analysis","data science",
    "statistics","a/b testing","regression","classification","clustering",
]

SOFT_SKILLS = [
    "communication","leadership","teamwork","problem solving","critical thinking",
    "time management","collaboration","adaptability","creativity","analytical",
    "detail oriented","self motivated","presentation","mentoring","project management",
]

class KeywordExtractor:

    def extract_tfidf_keywords(self, resume_text: str, jd_text: str, top_n: int = 40) -> Dict:
        try:
            vectorizer = TfidfVectorizer(
                ngram_range=(1, 3),
                stop_words='english',
                max_features=200,
                min_df=1
            )
            corpus = [jd_text, resume_text]
            tfidf_matrix = vectorizer.fit_transform(corpus)
            feature_names = vectorizer.get_feature_names_out()
            jd_scores = tfidf_matrix[0].toarray()[0]
            top_indices = np.argsort(jd_scores)[::-1][:top_n]
            jd_keywords = [feature_names[i] for i in top_indices if jd_scores[i] > 0]
        except:
            jd_keywords = self._simple_keywords(jd_text)

        resume_lower = resume_text.lower()
        jd_lower = jd_text.lower()

        matched = []
        missing = []
        for kw in jd_keywords:
            if kw.lower() in resume_lower:
                matched.append(kw)
            else:
                missing.append(kw)

        tech_matched = [s for s in TECH_SKILLS if s in resume_lower and s in jd_lower]
        tech_missing = [s for s in TECH_SKILLS if s not in resume_lower and s in jd_lower]

        all_matched = list(set(matched + tech_matched))
        all_missing = list(set(missing + tech_missing))
        all_missing = [m for m in all_missing if m not in all_matched]

        return {
            "matched": all_matched[:25],
            "missing": all_missing[:20],
            "jd_keywords": jd_keywords[:30],
        }

    def _simple_keywords(self, text: str) -> List[str]:
        words = re.findall(r'\b[a-zA-Z][a-zA-Z\+\#\.]{2,}\b', text)
        stopwords = {'the','and','for','with','that','this','are','from','have','will','your','our','you','can','all','any','was','been','has','more'}
        return list(set([w.lower() for w in words if w.lower() not in stopwords]))[:40]

    def categorize_keywords(self, keywords: List[str]) -> Dict:
        result = {"technical": [], "soft": [], "domain": []}
        for kw in keywords:
            kw_lower = kw.lower()
            if any(s in kw_lower for s in TECH_SKILLS):
                result["technical"].append(kw)
            elif any(s in kw_lower for s in SOFT_SKILLS):
                result["soft"].append(kw)
            else:
                result["domain"].append(kw)
        return result

    def get_keyword_match_score(self, matched: List, total_jd: List) -> float:
        """
        Safe keyword match %.

        Computes: (matched_required / total_required) * 100, capped at 100.
        Only counts matches that exist in the provided total_jd list.
        """
        if not total_jd:
            return 0.0

        required = {str(k).strip().lower() for k in total_jd if str(k).strip()}
        if not required:
            return 0.0

        matched_set = {str(k).strip().lower() for k in matched if str(k).strip()}
        matched_required = len(required & matched_set)
        pct = (matched_required / len(required)) * 100
        return round(min(100.0, pct), 1)

keyword_extractor = KeywordExtractor()
