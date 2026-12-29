This is an excellent project idea! And I would recommend building it as a **real-world AI-powered product**, not just a simple job application bot.

You can build a system where a user provides a job application URL, the application analyzes the job, fills in the required details, uploads the appropriate resume, and submits the application—with the user's personal information protected through encryption.

The most interesting part is that you want **automation + AI + cybersecurity + data privacy** in one project.

Let's design it from A to Z.

# **Project: ApplyShield – AI-Powered Automated Job Application System**



AI + Automation + Cybersecurity

Full-stack project



[FastApply automates job applications across top platforms...](https://images.openai.com/static-rsc-4/2rqqjpFzeAp8NqiWNB9BtQezjBaXI6EXyONC3821NW-5UYeeEWtf2U06TXr0IfNn3aX54V_TLet2kfreEa2zToikuyrAvW9YnLbR22ZuLaW_FUs_x4nXMOyQiV5iWOVaFE6sLm2oFX4Ljj3-FsKdWaEx7cqRX7gg1ux_z3c1PDI?purpose=inline)

[HarborShield 360 - All-in-One Digital Protection Platform](https://images.openai.com/static-rsc-4/laVsWrGV5GOLms_QWGk8u7wxz_epI2JrKcBhKEb_SQ9TGD-IK8UFA5kz0k3R8fqRFEkXbdptC05LaUoopkbgrEaoqChWiB5ktGTJvA9yZ-3gj_Kn8ZOldv9waZaft0jVAiHj1J-i9y1sbHW0EvTOkAggQsQg2j6pEDpm8W4QHHM?purpose=inline)

[The Candidature | Jobs that fit you. Not your resume.](https://images.openai.com/static-rsc-4/KZqtnPSEW_LasTaQVFYA1jzfB_F9BAzf7x7831fSc2JuEv6Y1F4mAZLdF8SuwoH8vNTUuyP-0S0WLEtLjVskNhyBljkJYJIFVk83wblLz9nyE1nW_2pzeE6l095qV-pf7jIZIFlWHhQfk-yuKnzfGEy9KHO8m_kAOp_8bH4L1b0?purpose=inline)

15

**Project vision:**

A secure AI-powered platform that automatically applies for jobs using a job URL, matches the job description with the user's profile, fills out application forms, and securely stores personal information using strong encryption.

## **1. How will your project work?**

Imagine this scenario:

You find a job on LinkedIn, Naukri, Indeed, or a company career portal.

Instead of manually filling in 20–30 fields, you copy the job application URL and paste it into ApplyShield.

## **ApplyShield workflow**

**Step 1: Paste Job URL**

User provides the job application link.

**Step 2: AI Job Analysis**

Extracts job title, skills, experience, and requirements.

**Step 3: Resume Matching**

Compares the user's resume against the job description.

**Step 4: Secure Data Retrieval**

Decrypts only the necessary information when needed.

**Step 5: Automated Form Filling**

Fills the supported application fields and uploads the resume.

**Step 6: User Approval**

User reviews the completed application before submission.

**Step 7: Application Tracking**

Records the result and application status.

The user should remain in control of final submission. CAPTCHA, MFA, and other anti-bot restrictions should be handled through user interaction, not bypassed.

## **2. Main features you should develop**

I recommend dividing the project into eight major modules.

| Module                 | Function                                   |
| ---------------------- | ------------------------------------------ |
| Authentication         | Secure user login and registration         |
| Encrypted Vault        | Stores personal information securely       |
| Job Analyzer           | Extracts job requirements from URLs        |
| AI Resume Matcher      | Measures resume-job compatibility          |
| Application Automation | Fills application forms                    |
| AI Answer Generator    | Generates answers to application questions |
| Application Tracker    | Tracks submitted applications              |
| Security Dashboard     | Shows encryption and security status       |

### **Feature 1: User profile and encrypted vault**

This is the most important component.

The user enters their information once:

- Full name
- Email address
- Phone number
- Current location
- Educational qualifications
- Technical skills
- Work experience
- Resume and cover letter
- LinkedIn and GitHub URLs

**Your requirement: All sensitive information must remain encrypted.**

I recommend the following security architecture:

## **Encryption architecture**

**User's Personal Data**

Resume, email, phone, address, etc.

**AES-256-GCM Encryption**

Encrypts data before persistent storage.

**Encrypted Database**

Stores ciphertext, not readable personal information.

**Secure Key Management**

Encryption keys are stored separately from the database.

**Recommended security technologies:**

- AES-256-GCM: Data encryption.
- Argon2id: Password hashing/key derivation.
- TLS 1.3: Secure communication.
- Fernet: Alternative authenticated encryption for simpler Python implementations.
- HashiCorp Vault or a cloud KMS: Secure key management.

Important distinction: Passwords should be hashed, not encrypted. Encryption keys should never be stored alongside encrypted user data.

For the strongest privacy design, consider client-side encryption: the browser encrypts personal information before sending it to your backend. Your server stores ciphertext and does not have unrestricted access to the user's encryption key.

One important limitation: when the automation engine needs to fill a form, it must temporarily access the required decrypted information. Minimize this exposure, avoid logging it, and clear temporary data after use.

## **3. AI-powered job analysis**

When a user provides a URL, your system should:

1. Access the supported job application page.
2. Extract the job description.
3. Identify the company and job title.
4. Extract required technical skills.
5. Identify educational requirements.
6. Identify experience requirements.
7. Identify application questions.

Example:

**Job URL**

[https://company.com/careers/ai-engineer](https://company.com/careers/ai-engineer?utm_source=chatgpt.com)

**AI-extracted job information**

Position

**AI Engineer**

Experience

**0–2 years**

Location

**Bengaluru**

**Required skills**

Python

Machine Learning

SQL

Deep Learning

FastAPI

Technologies:

- Python
- BeautifulSoup
- Playwright
- LLM API or local LLM
- Pydantic for structured extraction

Note: Some job portals require login or dynamically load their content. Your system should support approved integrations and accessible pages rather than trying to circumvent their restrictions.

## **4. AI resume matching system**

This is where your AI/ML knowledge comes into play.

Your system compares:

- Job description
- Resume
- Skills
- Education
- Experience
- Projects

For example, if a job requires Python, SQL, and Machine Learning, your system checks whether the resume contains evidence of those skills.

**Example resume matching**

**Job compatibility**

# **87%**

| Skill            | Match |
| ---------------- | ----- |
| Python           | 100%  |
| Machine Learning | 90%   |
| SQL              | 85%   |
| Deep Learning    | 80%   |
| FastAPI          | 60%   |

Illustrative scores, not actual model results.

You can use:

- Sentence Transformers
- Embeddings
- Cosine similarity
- NLP
- Scikit-learn

Don't just match keywords. Evaluate whether the resume provides actual evidence of each required skill.

## **5. Automated application engine**

This is the core of your project.

Use **Playwright with Python**.

It can interact with supported web application forms.

For example:

| Application field | Information            |
| ----------------- | ---------------------- |
| First Name        | From encrypted profile |
| Last Name         | From encrypted profile |
| Email             | From encrypted profile |
| Phone             | From encrypted profile |
| Education         | From encrypted profile |
| Skills            | From encrypted profile |
| Resume            | Selected resume file   |

Your automation engine should:

1. Open the job application URL.
2. Identify supported form fields.
3. Map form labels to profile fields.
4. Retrieve only the required information.
5. Decrypt information temporarily.
6. Fill the form.
7. Upload the selected resume.
8. Show a preview.
9. Submit after user approval.
10. Save the application result.

**Important:** Build separate adapters for different application platforms. For example, Greenhouse, Lever, and Workday may have different form structures. Don't assume one automation script will work everywhere.

Also, your system must not invent information or provide false answers to eligibility, work authorization, salary, or experience questions.

## **6. AI answer generator**

Many companies ask additional questions during applications:

- Why do you want to join our company?
- Why should we hire you?
- Describe your technical experience.
- What makes you suitable for this position?

Your AI module can generate answers based on the user's actual profile and the job description.

For example:

**Question:** Why should we hire you?

**AI-generated response:** A concise answer based on the applicant's genuine skills, education, projects, and experience.

The user should review the generated answers before submission.

You can use:

- Llama or another local LLM.
- OpenAI API.
- LangChain (optional).
- Prompt engineering.
- RAG for retrieving relevant facts from the user's profile.

For maximum privacy, a local LLM is worth considering. If you use an external AI API, personal information may leave your infrastructure. Either avoid sending identifying information or obtain explicit consent and use a provider with suitable data-handling protections.

## **7. Application tracking dashboard**

After submitting applications, the system should maintain a history.

[Hyrion - Application Memory Engine](https://images.openai.com/static-rsc-4/yppRQ8dE6GZ6D3blYtcZTRX0OLeiTU49XhdsRaMzbmeFIDZwKU4Gq899Jq9cZlx8qXfyx1NFbf6lpp3Za54y7OS6SRNHGappJ2IrsVpzyn7T3NwVnuoLv7SHWMFgUgtksokUj4yfS_rEsCABA_7C62RuWVljATM8LtHwpza35KM?purpose=inline)

[hyrion.ai](https://www.hyrion.ai/?utm_source=chatgpt.com)

Suggested dashboard:

| Company   | Position         | Status    |
| --------- | ---------------- | --------- |
| Google    | AI Engineer      | Applied   |
| Microsoft | ML Engineer      | Pending   |
| Amazon    | Python Developer | Interview |
| Infosys   | Data Analyst     | Rejected  |

Additional features:

- Total applications.
- Applications per day.
- Interview invitations.
- Rejections.
- Pending applications.
- Duplicate application detection.
- Application dates.
- Follow-up reminders.

Don't assume an application was submitted just because the form was filled. Record success only when you have a reliable submission confirmation.

## **8. Security dashboard**

This is what will differentiate your project from ordinary job automation tools.

[Fasoo DSPM Reviews 2026: Details, Pricing, & Features | G2](https://images.openai.com/static-rsc-4/xurEqj3UQi5M5EGhP6Ra0LYm4JSReKP2Ck55X_0fTgFnnzVRlnVuWTfHqL64PT3HC6k1F7FW1_Gd-oDk2FLDQlEQjtaJAH2YAqMvxyvzbd-4VtSJ6gtccJTYoy3k8uDgkcsN4OLGM459RK1ZVveYnkSKvNk7CCEz2MH8kupo358?purpose=inline)

[g2.com](https://www.g2.com/products/fasoo-dspm/reviews?utm_source=chatgpt.com)

Your security dashboard should show:

| Security feature         | Status example |
| ------------------------ | -------------- |
| Data encryption          | Enabled        |
| Secure connections       | Enabled        |
| Password hashing         | Enabled        |
| Key separation           | Enabled        |
| Access control           | Enabled        |
| Sensitive-data logging   | Disabled       |
| Automatic session expiry | Enabled        |

Other security features:

- Two-factor authentication.
- Automatic logout.
- Session management.
- Login activity monitoring.
- Rate limiting.
- Data deletion.
- Account export.
- Encryption-key rotation.
- Audit logs without personal information.

# **9. Complete technology stack**

Here is the stack I recommend for this project.

## **Recommended tech stack**

[File:React-icon.svg - Wikimedia Commons](https://images.openai.com/static-rsc-4/tjuq8CSZsQxTIdZtFonmGxDMC9ab1kuxbAMTay7xUOjRnFzy6g3DFGnUmpXhbemPkyGR0_vElHKNIctox1iYcGqay3smAf4wC32agNSKIrsOtt8AiamAsaeUtHPTJ31PQ8fxzKCF2EoPNk1sxzHFAlF7n9f5TlmeZ-h4QMBDzyY?purpose=inline)

**Frontend**

React.js + Tailwind CSS

[Akmal | Professional Software Developer](https://images.openai.com/static-rsc-4/BsdD2pcb5w4w8uVWtMnEP9ysztshVHrAHNDowjgCoUO95bukcU4Rq2evpQUKeWM2WyQ624mxm2cRqyDiTSkUN-x-efQ_mcfHQtebF8ouq-J1VhL-ajZa43I3k1FtTmm1HfataXc-R6Nv0voK9iUQKEvH0ixGJbPH6E2HgU_R0mM?purpose=inline)

**Backend**

Python + FastAPI

[Homepage | DAO Systems Latino América](https://images.openai.com/static-rsc-4/S5rfUWpdahNrwuWj5WLrEglYfYQvGIihldTZtMXN3rhPAz_mzayK7AxRC9-_byOkD6dL65Y3EHx7iVS75PihiX34gaj0l8Dg2MOftoc5qTVT_Yie_nrO0ZAKPUEmmZ0hNjxtiqFUvnpqbHXBoJrQDmWvrpzzPSZUtb2UU8KpMPw?purpose=inline)

**Database**

PostgreSQL

[Playwright Test Automation With JavaScript - Getting Started](https://images.openai.com/static-rsc-4/8BI1gtXWhyE5O2DlO12R6iv9Min_dw7-ds0lIn4OxVecncKMT6sYZSmALVpmjPpHvQvvVSNI6so_yFKK93w06_r4uKDqqbF9MQaT6WW8XvKOL9zZlOhR0BQ1r9HdeBCxhZaZ0INzeRDE2fne903_YSM3CjDmh62fpk1gNToE3ts?purpose=inline)

**Browser automation**

Playwright

[Habitat-GS: A High-Fidelity Navigation Simulator with Dynamic Gaussian Splatting](https://images.openai.com/static-rsc-4/VWIZ7E_UMS4IBW-nE4IbCceMyY68qm4DqujY8zHNyzSTqHN1UHdqUgr-5QQhxfYvu53rKwdL8BGPyFSFmwwckxnWYjCtKpt8ujKHLmR05fGPMvXvJVY345UlW6AqLqxw7K2b4AFn6-sXkn5hVxs3zf7SXB_aKo_E1g78oQkJpx4?purpose=inline)

**AI / NLP**

Sentence Transformers + LLM

[Cryptography - Free security icons](https://images.openai.com/static-rsc-4/k3WbucKLvtlrHDaQl2s-aA8BSrpyP8hlVLXuywr9QmKv6xHh9gdN1V6nb5Wv4xXUjWhcAUpwyFSGK3Sh18QgwXpwSyayu9hrLMN0GsXrXCTmOlXQFK5OziVEtRSPaZ5Eow8qz_8ibJMGzI3jet_n-tf3PcjHzcfFohynuYpzl_4?purpose=inline)

**Security**

AES-256-GCM + Argon2id + KMS

[Learn How to Develop, Deploy, and Run Your Application with Docker | by Neeraj Kushwaha | Medium](https://images.openai.com/static-rsc-4/vpeCahKUt8HLTzNJcfyZuraqvPe4DYkQcZ6H_bYFxktcjGE9IzKNCy_2wzufjFg1CV4gCPUSKqyNqOP1LsjwqsGi_Ptm9bXovNu4KVQgDh00UrSckl0PXpeQz3Fy185kJss3Wgjsqi7965WWyoiWi3LAsk2u_qRKHUOJ4rIUl0s?purpose=inline)

**Deployment**

Docker + GitHub Actions

## **10. Database architecture**

I recommend these tables:

| Table              | Purpose                                   |
| ------------------ | ----------------------------------------- |
| users              | Account information                       |
| encrypted_profiles | Encrypted personal information            |
| encrypted_resumes  | Encrypted resume files or file references |
| jobs               | Job details                               |
| applications       | Application history                       |
| application_events | Application progress                      |
| encryption_keys    | Key metadata, never raw encryption keys   |
| audit_logs         | Security events                           |

For additional privacy, encrypt sensitive application details, resume content, and personal identifiers. Keep only the minimum metadata necessary for application tracking.

## **11. Overall system architecture**

Here is the architecture you should aim to implement.

\#chatgpt-mermaid-\_r_vp\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_vp\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_vp\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_vp\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_vp\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_vp\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_vp\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_vp\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_vp\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_vp\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_vp\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_vp\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_vp\_ p{margin:0;}#chatgpt-mermaid-\_r_vp\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_vp\_ .label text,#chatgpt-mermaid-\_r_vp\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .node rect,#chatgpt-mermaid-\_r_vp\_ .node circle,#chatgpt-mermaid-\_r_vp\_ .node ellipse,#chatgpt-mermaid-\_r_vp\_ .node polygon,#chatgpt-mermaid-\_r_vp\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .rough-node .label text,#chatgpt-mermaid-\_r_vp\_ .node .label text,#chatgpt-mermaid-\_r_vp\_ .image-shape .label,#chatgpt-mermaid-\_r_vp\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_vp\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .rough-node .label,#chatgpt-mermaid-\_r_vp\_ .node .label,#chatgpt-mermaid-\_r_vp\_ .image-shape .label,#chatgpt-mermaid-\_r_vp\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_vp\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_vp\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_vp\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_vp\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_vp\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_vp\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_vp\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_vp\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_vp\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_vp\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_vp\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_vp\_ .icon-shape,#chatgpt-mermaid-\_r_vp\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_vp\_ .icon-shape p,#chatgpt-mermaid-\_r_vp\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_vp\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_vp\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_vp\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_vp\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_vp\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_vp\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_vp\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_vp\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_vp\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_vp\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_vp\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_vp\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_vp\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_vp\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_vp\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_vp\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .node rect,#chatgpt-mermaid-\_r_vp\_ .node circle,#chatgpt-mermaid-\_r_vp\_ .node ellipse,#chatgpt-mermaid-\_r_vp\_ .node polygon,#chatgpt-mermaid-\_r_vp\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_vp\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_vp\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_vp\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_vp\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_vp\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}User / React DashboardFastAPI BackendAuthentication & AuthorizationEncrypted Profile VaultKey Management ServiceJob URL AnalyzerJob Description ExtractorAI Resume MatcherAI Answer GeneratorApplication Automation EnginePlaywright BrowserSupported Job PortalsUser ApprovalApplication SubmissionApplication Tracker

One important architecture decision: keep browser automation in an isolated worker, not directly inside your main API process. Give it short-lived access to only the necessary decrypted data, and never expose encryption keys to the browser page itself.

# **12. Development roadmap: 8 weeks**

Don't try to build everything simultaneously. Build it in stages.

Suggested development plan

1. **Week 1 – Project foundation**
   - Set up React and FastAPI.
   - Build registration and login.
   - Design the dashboard.
   - Configure PostgreSQL.
2. **Week 2 – Encryption system**
   - Implement AES-256-GCM.
   - Implement Argon2id.
   - Build the encrypted profile vault.
   - Test encryption and decryption.
3. **Week 3 – Job analyzer**
   - Accept job URLs.
   - Extract job descriptions.
   - Identify skills and requirements.
   - Generate structured job data.
4. **Week 4 – AI resume matcher**
   - Upload resumes securely.
   - Extract resume information.
   - Implement embeddings.
   - Generate compatibility reports.
5. **Week 5 – Automation engine**
   - Learn Playwright.
   - Detect form fields.
   - Implement field mapping.
   - Fill supported job application forms.
6. **Week 6 – AI answer generator**
   - Integrate an LLM.
   - Generate application answers.
   - Add user review and editing.
7. **Week 7 – Application tracker**
   - Track applications.
   - Add status management.
   - Implement duplicate detection.
   - Create analytics.
8. **Week 8 – Security and deployment**
   - Conduct security testing.
   - Test authorization boundaries.
   - Implement secure logging.
   - Dockerize the application.
   - Deploy the MVP.

# **13. Security testing – make this a serious engineering project**

Encryption alone does not make an application secure.

You should test these scenarios:

| Test                             | Expected result                 |
| -------------------------------- | ------------------------------- |
| Database stolen                  | Personal data remains encrypted |
| Invalid login                    | Access denied                   |
| User A accesses User B's profile | Access denied                   |
| Wrong encryption key             | Decryption fails                |
| Session expires                  | User must authenticate again    |
| Duplicate application            | Duplicate warning               |
| Sensitive data in logs           | No exposure                     |
| Unauthorized browser access      | Blocked                         |

Also implement:

- OWASP Top 10 security checks.
- Dependency vulnerability scanning.
- Automated authorization tests.
- Backup encryption.
- Key rotation and recovery procedures.
- Secure file upload validation.

**A particularly important test:** If somebody steals your PostgreSQL database, can they read the user's resume, phone number, email, and other personal information? Your answer should be no.

# **14. What should your first MVP contain?**

I don't recommend building all eight modules immediately.

Start with these six features:

**ApplyShield MVP**

Version 1.0

Development checklist

**0/6 completed**

User registration and login

Encrypted profile and resume storage

Paste a job application URL

Extract and analyze job requirements

Automatically fill one supported application platform

Review and approve before submission

Once the MVP works, expand to more application platforms, AI-generated answers, analytics, and advanced security features.

# **15. What makes this project different?**

There are already job automation tools in the market. Your differentiation should be:

1. **Privacy-first architecture:** Personal information encrypted before persistent storage.
2. **AI job matching:** Selects the right resume based on actual job requirements.
3. **Intelligent automation:** Understands form fields instead of relying only on fixed coordinates.
4. **Secure AI processing:** Minimizes exposure of personal information to external AI services.
5. **Human approval:** Prevents accidental or incorrect submissions.
6. **Application intelligence:** Maintains a complete application history.

## **16. My recommendation for your development approach**

Since your objective is to become an AI Engineer, this project can demonstrate several valuable engineering skills:

| Domain        | What you will learn                        |
| ------------- | ------------------------------------------ |
| AI/ML         | NLP, embeddings, semantic matching         |
| Generative AI | LLMs, RAG, structured outputs              |
| Backend       | FastAPI, REST APIs                         |
| Automation    | Playwright                                 |
| Cybersecurity | Encryption, authentication, key management |
| Database      | PostgreSQL                                 |
| DevOps        | Docker, CI/CD                              |

You could eventually turn this into a SaaS product, but first build a reliable, secure MVP.

# **17. Let's finalize the project direction**

Before we start writing code, I want to establish three architectural decisions.

**1. What type of application do you want?**

Web application (React + FastAPI) — Recommended

Desktop application (Python)

Chrome extension

**2. How should personal data be protected?**

Client-side encryption — server stores ciphertext (Recommended)

Server-side encryption with a separate KMS

Completely local storage and processing

**3. How should applications be submitted?**

Automatically fill, then user approves submission (Recommended)

Fully automatic submission where explicitly permitted

Assistive mode: fill forms, user handles submission

Finalize project architecture&#x20;

**My verdict:** Build ApplyShield as a privacy-first AI job application assistant. The combination of AI, browser automation, and encryption makes it a much stronger portfolio project than a conventional job application tracker.