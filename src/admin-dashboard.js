import React from "react";
import { Box, H2, H4, Text, Button, Illustration } from "@adminjs/design-system";

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e6e0c7",
  borderRadius: "14px",
  padding: "20px",
  minHeight: "140px",
};

const Dashboard = () => {
  return (
    <Box variant="grey" p="xxl">
      <Box
        style={{
          display: "flex",
          gap: "24px",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <Illustration variant="Rocket" />
        <Box>
          <H2>Tableau de bord ESTIM</H2>
          <Text>
            Gestion rapide des infrastructures, pÃ©dagogie et planning. CrÃ©ez vos donnÃ©es
            en quelques clics et gardez tout propre.
          </Text>
          <Box mt="lg" style={{ display: "flex", gap: "12px" }}>
            <Button variant="primary">Nouvelle annonce</Button>
            <Button variant="outlined">Nouvelle classe</Button>
          </Box>
        </Box>
      </Box>

      <Box
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
        }}
      >
        <Box style={cardStyle}>
          <H4>Infrastructure</H4>
          <Text>Campus, salles, niveaux.</Text>
        </Box>
        <Box style={cardStyle}>
          <H4>PÃ©dagogie</H4>
          <Text>FiliÃ¨res, classes, semestres.</Text>
        </Box>
        <Box style={cardStyle}>
          <H4>Planning</H4>
          <Text>Emplois du temps interactifs.</Text>
        </Box>
        <Box style={cardStyle}>
          <H4>Communication</H4>
          <Text>Annonces et actualitÃ©s.</Text>
        </Box>
      </Box>
    </Box>
  );
};

export default Dashboard;
